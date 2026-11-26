# TODO — Complementos SUSE-DF

## Entrada segura do SOS

- [x] O SOS continua a funcionar sem biometria e sem depender de áudio, notificações ou WebRTC.
- [x] A Edge Function valida autenticação, coordenadas e tipo de acionamento e chama `trigger_emergency_rpc`.
- [x] O frontend prefere a Edge Function e usa somente o RPC protegido como fallback quando a função ainda não está publicada ou está indisponível.
- [x] Foi removido o fallback de inserção direta no navegador em `emergency_alerts`.

## Observabilidade operacional

- [x] Registar criação, falha de Edge Function/RPC, início/falha de áudio e sincronização offline em `monitoring_events`.
- [x] Os eventos são não bloqueantes e não podem impedir a criação do SOS.
- [x] A migração inclui RLS para eventos próprios e leitura de gestão autorizada.

## Áudio WebRTC

- [x] A sessão usa `session_id` e `session_token` distintos.
- [x] O servidor valida sessão ativa, validade temporal e correspondência com a ocorrência antes de entrar na sala.
- [x] CORS é configurável por variável de ambiente.
- [x] Biometria não participa neste fluxo.

## Publicação pendente

- [ ] Aplicar `backend/observability/01_monitoring_events.sql` no projeto Supabase.
- [ ] Publicar `supabase/functions/trigger-emergency` e configurar `ALLOWED_ORIGINS`.
- [ ] Fazer deploy do `apps/signaling-server` com `SUPABASE_SERVICE_ROLE_KEY` e `SIGNALING_ALLOWED_ORIGINS`.
- [ ] Configurar TURN antes de depender de áudio WebRTC em redes móveis/corporativas.
