import {MusicAssistantTransport as BaseTransport} from './ma-transport.js';
/** Playback queue selection stays in the application; the installed manager transport is unchanged. */
export class MusicAssistantTransport extends BaseTransport{
  async snapshot(playerId) {
    const player = await this.command("players/get", {
      player_id: playerId,
      raise_unavailable: true,
    });
    const queues = await this.command("player_queues/all");
    const preferred=player.active_group||player.synced_to||player.active_source||player.player_id;
    const queue=Array.isArray(queues)?queues.find(q=>q.queue_id===preferred)||queues.find(q=>q.queue_id===player.player_id):null;
    let items = [];
    if (queue)
      items = await this.command("player_queues/items", {
        queue_id: queue.queue_id,
        limit: 25,
        offset: Math.max(0, queue.current_index || 0),
      });
    return { player, queue, items: Array.isArray(items) ? items : [], queueIds:Array.isArray(queues)?queues.map(q=>q.queue_id).filter(id=>typeof id==='string').slice(0,256):[] };
  }
}
