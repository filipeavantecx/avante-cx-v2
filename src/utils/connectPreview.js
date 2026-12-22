// Isolated visual fixtures. Not used by production unless explicitly built in preview mode.
const stamp='2026-12-21T13:25:00-03:00'
export const previewConversations=[
 {wa_id:'demo-camila',profile_name:'Camila Almeida',last_message_preview:'Perfeito, obrigada!',last_message_at:stamp,unread_count:2,last_direction:'IN',last_status:'received'},
 {wa_id:'demo-roberto',profile_name:'Roberto Santos',last_message_preview:'Boleto de exemplo',last_message_at:'2026-12-21T12:10:00-03:00',unread_count:0,last_direction:'OUT',last_status:'read'},
 {wa_id:'demo-mariana',profile_name:'Mariana Borges',last_message_preview:'Qual o horário do evento?',last_message_at:'2026-12-21T11:00:00-03:00',unread_count:1,last_direction:'IN',last_status:'received'},
 {wa_id:'demo-lucas',profile_name:'Lucas Ferreira',last_message_preview:'Aguardando entrega',last_message_at:'2026-12-20T15:00:00-03:00',unread_count:0,last_direction:'OUT',last_status:'sent'}
]
export const previewMessages={
 'demo-camila':[{id:'1',direction:'OUT',body:'Olá, Camila! Sua inscrição foi confirmada. Em breve, enviaremos os detalhes do evento.',message_at:'2026-12-21T13:00:00-03:00',status:'delivered'},{id:'2',direction:'IN',body:'Perfeito, obrigada! 😊',message_at:stamp}],
 'demo-roberto':[{id:'3',direction:'OUT',body:'Olá, Roberto! Recebemos sua inscrição de demonstração.',message_at:'2026-12-21T12:00:00-03:00',status:'read'},{id:'4',direction:'OUT',body:'Boleto de exemplo (sem validade)',message_type:'document',attachmentName:'Boleto_Exemplo.pdf',source_system:'avante_cx',status:'read',message_at:'2026-12-21T12:10:00-03:00'}],
 'demo-mariana':[{id:'5',direction:'IN',body:'Qual o horário do evento?',message_at:'2026-12-21T11:00:00-03:00'}],
 'demo-lucas':[{id:'6',direction:'OUT',body:'Obrigado pela participação!',message_at:'2026-12-20T14:00:00-03:00',status:'sent'},{id:'7',direction:'OUT',body:'Aguardando entrega',status:'sent',source_system:'avante_eventos',message_at:'2026-12-20T15:00:00-03:00'}]
}
export const previewStatus={counts:{contacts:4,messages:7,received:2,sent:5}}

export const previewDetails={'demo-camila':{contact:'verified',consent:{status:'verified',origin:'FORMULARIO',purpose:'Comunicações operacionais e avisos financeiros',recordedAt:'2026-12-18T09:00:00-03:00',term:'Termo de demonstração'}},'demo-roberto':{contact:'verified',consent:{status:'verified',origin:'CONTRATO',purpose:'Comunicações sobre serviços contratados',recordedAt:'2026-12-18T09:00:00-03:00',term:'Termo de demonstração'}},'demo-mariana':{contact:'unverified',consent:{status:'unverified'}},'demo-lucas':{contact:'verified',consent:{status:'revoked',origin:'FORMULARIO'}}};
