# Pacote de implantação — SUSE-DF

Este pacote contém as alterações preparadas localmente. A biometria não participa nem bloqueia o SOS.

## Supabase

1. Execute `backend/observability/01_monitoring_events.sql` no SQL Editor do projeto ativo.
2. Publique `supabase/functions/trigger-emergency/index.ts` como a função `trigger-emergency`.
3. Configure a variável `ALLOWED_ORIGINS` com `https://suse-df-web-web.vercel.app` e, se necessário, `http://localhost:5173`.
4. Confirme que o RPC `trigger_emergency_rpc` já está publicado.

## GitHub/frontend

Copie os caminhos de `apps/web/src/` para os mesmos caminhos do repositório `suse-df-web`. Depois faça commit e push para `main`. O build validado foi `npm run build`.

## Servidor de sinalização

Publique o conteúdo de `apps/signaling-server` num serviço Python/Railway. Configure apenas no servidor:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SIGNALING_ALLOWED_ORIGINS=https://suse-df-web-web.vercel.app`
- `PORT=8000`

Nunca coloque `SUPABASE_SERVICE_ROLE_KEY` no frontend ou no GitHub. Antes de depender do áudio WebRTC em produção, configure também TURN.
