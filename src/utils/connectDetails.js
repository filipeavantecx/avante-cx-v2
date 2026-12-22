export const deliveryLabels={accepted:'Aceita pela Meta',sent:'Enviada',delivered:'Entregue',read:'Lida',failed:'Falhou',queued:'Na fila',blocked:'Bloqueada',requires_reconciliation:'Em conciliação',received:'Recebida'}
export function deliveryLabel(s){return deliveryLabels[String(s||'').toLowerCase()]||'Não informado'}
export function queueState(c){
 const d=c?.last_direction,s=String(c?.last_status||'').toLowerCase()
 if(d==='IN')return 'active'
 if(d==='OUT'&&['read','delivered'].includes(s))return 'complete'
 if(d==='OUT'&&['queued','accepted','sent','failed','blocked','requires_reconciliation'].includes(s))return 'pending'
 return 'unknown'
}
export function visibleConversations(rows,filter){return rows.filter(c=>filter==='all'||(filter==='unread'?Number(c.unread_count)>0:queueState(c)===filter))}
export function latestOutbound(rows){return [...rows].reverse().find(m=>m.direction==='OUT')||null}
export function deliveryFacts(m){const s=String(m?.status||'').toLowerCase();return {status:deliveryLabel(s),delivery:['delivered','read'].includes(s)?'Confirmada':'Não confirmada',reading:s==='read'?'Confirmada':'Não confirmada'}}
export function mediaType(m){return ({document:'Documento',image:'Imagem',video:'Vídeo',audio:'Áudio',sticker:'Figurinha'})[m?.message_type]||null}
export function sourceLabel(s){return ({avante_cx:'AVANTE CX',avante_eventos:'AVANTE Eventos',central_avante:'Central AVANTE'})[s]||null}
