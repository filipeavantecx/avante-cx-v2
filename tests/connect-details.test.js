import {test} from 'node:test'
import assert from 'node:assert/strict'
import {queueState,visibleConversations,latestOutbound,deliveryFacts,mediaType,sourceLabel} from '../src/utils/connectDetails.js'
test('fila usa somente direção e estado conhecidos',()=>{assert.equal(queueState({last_direction:'IN'}),'active');assert.equal(queueState({last_direction:'OUT',last_status:'read'}),'complete');assert.equal(queueState({last_direction:'OUT',last_status:'sent'}),'pending');assert.equal(queueState({last_direction:'OUT'}),'unknown');assert.equal(visibleConversations([{unread_count:1},{unread_count:0}],'unread').length,1)})
test('não confunde envio com entrega ou leitura',()=>{assert.equal(deliveryFacts({status:'sent'}).delivery,'Não confirmada');assert.equal(deliveryFacts({status:'delivered'}).reading,'Não confirmada');assert.equal(deliveryFacts({status:'read'}).reading,'Confirmada');assert.equal(latestOutbound([{direction:'OUT',id:1},{direction:'IN'}]).id,1)})
test('origem e mídia desconhecidas não inventam dados',()=>{assert.equal(mediaType({message_type:'text'}),null);assert.equal(mediaType({message_type:'document'}),'Documento');assert.equal(sourceLabel('unknown'),null)})
