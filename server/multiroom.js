import {createHash,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {ampPercent} from '../shared/volume-curve.js';
import {normalizeRooms, roomLeader, roomOutputs, groupCandidate, roomRequest, startupJoinTargets} from '../shared/multiroom.js';
const bootSession=(()=>{try{return readFileSync('/proc/sys/kernel/random/boot_id','utf8').trim();}catch{return randomUUID();}})();

const conflict = message => Object.assign(Error(message), {status:409});
export class MultiroomService {
  constructor(music, {settleMs=1500,joinSettleMs=8000,stopSettleMs=3000,localId=music?.config.playerId,localOutput=()=>null}={}) { this.music = music; this.busy = false; this.settleMs=settleMs; this.joinSettleMs=joinSettleMs; this.stopSettleMs=stopSettleMs; this.localId=localId||null;this.localOutput=localOutput; }

  localPlayback() {
    if(!this.music)return false;
    const rooms=normalizeRooms(this.music.players,this.localId),local=rooms.find(p=>p.isLocal);
    if(!local?.available)return null;
    const leader=roomLeader(rooms,local.id);
    if(local.state==='playing'||leader?.state==='playing')return true;
    return leader?.available?false:null;
  }

  localIndependent(){
    if(this.music?.status!=='connected')return false;
    const local=normalizeRooms(this.music.players,this.localId).find(p=>p.isLocal);
    return !!local?.available&&!local.parentId&&!local.members.length&&local.type!=='group';
  }

  /** 3.28.10: remember the group a room measurement made this TuneBox leave, for an offer to go back (2 h). */
  offerRejoin(targetId){this.rejoin={id:randomUUID(),targetId,at:Date.now()};}
  rejoinOffer(rooms){
    const offer=this.rejoin,local=rooms.find(p=>p.isLocal);
    if(!offer||Date.now()-offer.at>2*3600e3||local?.parentId||local?.members.length){if(offer&&(local?.parentId||Date.now()-offer.at>2*3600e3))this.rejoin=null;return null;}
    const target=rooms.find(p=>p.id===offer.targetId);
    return target?{id:offer.id,targetId:target.id,name:target.name}:null;
  }
  status() {
    const music = this.music;
    // 3.28.10: TuneBox's own volume is its local amplifier (Music Assistant keeps a fixed 100 on its input).
    const output = this.localOutput?.(), limit = music?.config.volumeLimit ?? 40;
    const rooms = normalizeRooms(music?.players, this.localId).map(p => p.isLocal && output?.supported ? {...p, volume: output.value, muted: output.muted === true} : p);
    const selectedId = music?.playerId || null;
    const graph = rooms.map(({id, provider, type, available, canVolume, canMute, canPause, canGroup, canGroupWith, parentId, members, staticMembers}) => ({id, provider, type, available, canVolume, canMute, canPause, canGroup, canGroupWith:[...canGroupWith].sort(), parentId, members:[...members].sort(), staticMembers:[...staticMembers].sort()})).sort((a,b) => a.id.localeCompare(b.id));
    const revision = createHash('sha256').update(JSON.stringify([selectedId, graph])).digest('hex');
    return {
      connected: music?.status === 'connected', configured: !!music, mode: music ? 'music-assistant' : 'simulation',
      controlEnabled: music?.config.controlEnabled === true, limit, localLimit: ampPercent(limit), rejoin: this.rejoinOffer(rooms),
      selectedId, localId: this.localId, bootId:bootSession, revision, rooms, busy:this.busy||this.music?.controlBusy===true,
      sourceKey: music?.playback.queue[0]?.mediaKey || null,
      canTransfer: !!music?.queueId && music?.queueActive !== false && music?.playback.queue[0]?.id !== 'none',
      queuePlayers: music?.queueIds || [], observedAt:Date.now(),
    };
  }

  async read() {
    if (this.music?.status === 'connected' && !this.busy && !this.music.controlBusy) await this.music.refresh();
    return this.status();
  }

  async act(body) {
    const value = roomRequest(body);
    if(['volume','mute','group-volume','group-mute'].includes(value.action))throw conflict('Volume and mute on TuneBox only control its local amplifier. Use the main volume control.');
    if (this.busy||this.music?.controlBusy) throw conflict('Another room change is in progress.');
    if (!this.music || this.music.status !== 'connected') throw conflict('Connect Music Assistant to control rooms.');
    if (value.action !== 'select' && !this.music.config.controlEnabled) throw conflict('Music Assistant is read-only.');
    this.busy = true;
    this.music.roomCommandBusy = true;
    let commandSent = false;
    let confirmed = null;
    try {
      await this.music.refresh();
      const state = this.status();
      if (state.revision !== value.revision) throw conflict('Rooms changed. Review the current rooms and try again.');
      const room = state.rooms.find(p => p.id === value.playerId);
      if (!room || !room.available) throw conflict('This room is unavailable.');
      const command = async (name, args) => {
        if (name==='players/cmd/volume_set'&&args.volume_level>this.music.config.volumeLimit) throw conflict('Volume exceeds the saved limit.');
        commandSent = true;return this.music.transport.command(name, args);
      };
      const outputs = id => roomOutputs(state.rooms, id);
      const audible = players => {
        const own=players.filter(p=>p.id===this.localId),output=this.localOutput();
        if (!players.length||players.some(p=>!p.available)||own.some(p=>{const level=output?.supported?(output.muted?0:output.value):p.volume;return !Number.isFinite(level)||level>(output?.supported?state.localLimit:state.limit);}))throw conflict('Lower this TuneBox to its saved volume limit before starting or grouping music.');
      };
      const memberCommand = (add, remove) => command('players/cmd/set_members', {target_player:room.id, player_ids_to_add:add, player_ids_to_remove:remove});
      if (value.action === 'select') {
        await this.music.selectPlayer(room.id,{fromRooms:true});
        confirmed = next => next.selectedId===room.id;
      } else if (value.action === 'pause') {
        const leader = roomLeader(state.rooms, room.id);
        if (!leader?.available || !leader.canPause) throw conflict('Pause is unavailable for this room.');
        await command('players/cmd/pause', {player_id:leader.id});
        confirmed = next => next.rooms.find(p=>p.id===leader.id)?.state!=='playing';
      } else if(value.action==='join') {
        // 3.29.12 (owner, 18 December 2026: 3.29.11 showed "The room change could not be confirmed"): stopping
        // TuneBox's own music is part of the join itself. A separate confirmed pause failed when Music Assistant
        // kept reporting the local player as playing; stop is sent, given a moment, and the join decides.
        const own=value.stopOwn===true&&room.id===this.localId&&room.state==='playing'&&!room.parentId&&!room.members.length;
        const view=own?{...state,rooms:state.rooms.map(p=>p.id===room.id?{...p,state:'paused'}:p)}:state;
        if(room.id!==this.localId||!startupJoinTargets(view).some(p=>p.id===value.targetId))throw conflict('Choose a compatible playing room while this TuneBox is idle.');
        // The existing rooms are already audible. Check only the new local
        // endpoint; never lower or copy the leader's existing volume.
        audible([room]);
        if(own){
          await command('players/cmd/stop',{player_id:room.id});
          const stopUntil=Date.now()+this.stopSettleMs;
          while(Date.now()<stopUntil){await this.music.refresh();if(this.status().rooms.find(p=>p.id===room.id)?.state!=='playing')break;await new Promise(resolve=>setTimeout(resolve,100));}
        }
        await command('players/cmd/set_members',{target_player:value.targetId,player_ids_to_add:[room.id],player_ids_to_remove:[]});
        await this.music.selectPlayer(room.id,{fromRooms:true});
        confirmed=next=>next.rooms.find(p=>p.id===value.targetId)?.members.includes(room.id)&&next.rooms.find(p=>p.id===room.id)?.parentId===value.targetId;
      } else if (value.action === 'group') {
        if (room.parentId || !room.canGroup) throw conflict('This player does not support editing a group.');
        const add = value.members.filter(id => !room.members.includes(id));
        const remove = room.members.filter(id => !value.members.includes(id));
        if (remove.some(id => room.staticMembers.includes(id))) throw conflict('Permanent group members cannot be removed here.');
        for (const id of add) {
          const member = state.rooms.find(p => p.id === id);
          if (groupCandidate(room, member)) throw conflict('Choose an available compatible room outside another group.');
        }
        if (add.length) audible([...outputs(room.id), ...add.flatMap(outputs)]);
        if (add.length || remove.length) await memberCommand(add, remove);
        confirmed = next => {
          const actual=next.rooms.find(p=>p.id===room.id)?.members;
          return !!actual&&actual.length===value.members.length&&value.members.every(id=>actual.includes(id));
        };
      } else if (value.action === 'leave') {
        const parent = state.rooms.find(p => p.id === room.parentId);
        if (!parent?.available || !parent.canGroup || !parent.members.includes(room.id)) throw conflict('The group leader is unavailable.');
        if (parent.staticMembers.includes(room.id)) throw conflict('Permanent group members cannot leave here.');
        await command('players/cmd/set_members', {target_player:parent.id, player_ids_to_add:[], player_ids_to_remove:[room.id]});
        confirmed = next => !next.rooms.find(p=>p.id===parent.id)?.members.includes(room.id)&&next.rooms.find(p=>p.id===room.id)?.parentId!==parent.id;
      } else if (value.action === 'transfer') {
        const source = roomLeader(state.rooms, state.selectedId);
        const target = state.rooms.find(p => p.id === value.targetId);
        if (!source || source.id !== room.id || !state.canTransfer || state.sourceKey !== value.sourceKey) throw conflict('The playing track or selected room changed. Review the move again.');
        if (!target?.available || target.parentId || target.id === source.id || !state.queuePlayers.includes(target.id)) throw conflict('Choose a different available room or group with a Music Assistant queue.');
        const queues = await this.music.transport.command('player_queues/all');
        if (!Array.isArray(queues) || !queues.some(q => q.queue_id === this.music.queueId) || !queues.some(q => q.queue_id === target.id)) throw conflict('The source or destination queue is unavailable.');
        audible(outputs(target.id));
        await command('player_queues/transfer', {source_queue_id:this.music.queueId, target_queue_id:target.id, auto_play:this.music.playback.playing === true});
        await this.music.selectPlayer(target.id,{fromRooms:true});
        confirmed = next => next.selectedId===target.id&&next.sourceKey===value.sourceKey;
      }
      const until=Date.now()+(value.action==='join'?this.joinSettleMs:this.settleMs);
      while(true){
        await this.music.refresh();
        if(!confirmed||confirmed(this.status()))break;
        if(Date.now()>=until)throw conflict('The room change could not be confirmed. Check the current rooms before trying again.');
        await new Promise(resolve=>setTimeout(resolve,100));
      }
    } catch (error) {
      if (commandSent) {
        try { await this.music.refresh(); } catch { this.music.failed('Room state refresh failed'); }
        throw conflict('The room change could not be confirmed. Check the current rooms before trying again.');
      }
      if (error.status) throw error;
      throw conflict('Rooms could not be refreshed. Check the Music Assistant connection.');
    } finally { this.busy = false; this.music.roomCommandBusy=false; }
    return this.status();
  }
}
