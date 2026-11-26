# Plano de implementação — complementos SUSE-DF

## Objetivo

Adicionar ao sistema ativo uma camada segura de acionamento, observabilidade operacional e áudio WebRTC protegido, sem permitir que biometria bloqueie ou condicione a criação de um SOS.

## Decisões

- O SOS continua a ser criado pelo RPC `trigger_emergency_rpc`, com prevenção de duplicados.
- A Edge Function `trigger-emergency` será a entrada preferencial e chamará o RPC com o contexto autenticado do utilizador.
- Se a Edge Function ainda não estiver publicada, o frontend usa apenas o RPC como fallback compatível; não existe inserção direta em `emergency_alerts`.
- Biometria é opcional e pós-acionamento: nunca é chamada para autorizar, rejeitar ou atrasar o SOS.
- Áudio e notificações são complementos não bloqueantes: falhas ficam registadas, mas não anulam a ocorrência.
- A sinalização WebRTC valida sessão, token, validade e ocorrência antes de aceitar uma sala.

## Estrutura

- `apps/web/src/services/EmergencyService.js`: entrada comum do SOS, Edge Function + fallback RPC e eventos de monitorização.
- `supabase/functions/trigger-emergency/index.ts`: validação de pedido/autenticação e chamada do RPC.
- `apps/signaling-server/server.py`: autenticação e isolamento das salas Socket.IO.
- `backend/observability/01_monitoring_events.sql`: eventos operacionais e políticas RLS.
- `apps/web/src/services/audio/AudioLiveService.js`: sessão WebRTC com token separado do ID da sessão.
