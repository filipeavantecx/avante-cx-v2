# Laboratório local — contratos assinados AVANTE CX

Somente dados e operadores fictícios. Não é a produção, não conecta à Clicksign nem à Meta, não usa senhas reais e não envia WhatsApp. Não publicar o container na internet. O banco descartável é inicializado no próprio container. Apenas o PDF fictício gerado pelo laboratório é aceito no upload.

## Abrir no Windows com Docker Desktop

A partir do repositório avante-cx-v2, na branch feat/clicksign-manual-hml-ui-20261127:

```powershell
docker compose -f compose.manual-hml.yml up --build
```

Após a mensagem AVANTE_LOCAL_HML_READY, abra http://127.0.0.1:8765 (não use localhost ou o IP de rede).

1. Baixe o PDF fictício gerado.
2. Entre como importador de teste e selecione CONT_FIXTURE.
3. Importe o PDF, confirme a declaração e valide.
4. Entre como revisor de teste. Baixe o documento e registre a revisão.
5. Prepare a prévia da mensagem oficial com destinatário fictício.
6. Confira autorizações. Simule autorização, confira novamente, simule revogação e STOP.
7. Observe que o botão de envio permanece bloqueado em todos os cenários.

Para encerrar e descartar os dados:

```powershell
docker compose -f compose.manual-hml.yml down
```

O laboratório é um pacote dedicado de demonstração, não a implantação definitiva. Não substitui comprovação de identidade, validação de confiança histórica, consentimento real, integração dos serviços definitivos e autorização de piloto.
