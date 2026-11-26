# Instruções de Deploy - Signaling Server

## 1. Pré-requisitos
- Conta no Railway (ou outro provedor de container)
- Supabase URL e Service Role Key

## 2. Variáveis de Ambiente
Configure as seguintes variáveis no seu ambiente de deploy:

```env
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-chave-secreta
PORT=8000
SIGNALING_ALLOWED_ORIGINS=https://suse-df-web-web.vercel.app
```

## 3. Deploy no Railway
1. Conecte este repositório ao Railway.
2. Aponte o diretório raiz para `apps/signaling-server`.
3. O Railway detectará o `Dockerfile` automaticamente.
4. Adicione as variáveis de ambiente.
5. O serviço estará disponível em `https://seu-app.up.railway.app`.

O servidor valida `session_id`, `session_token`, ocorrência e validade da sessão em `audio_sessions` antes de aceitar uma sala. A chave `SUPABASE_SERVICE_ROLE_KEY` deve existir apenas no servidor; nunca deve ser colocada no frontend. Para produção, configure também um servidor TURN e inclua-o no cliente WebRTC, porque STUN sozinho não atravessa todas as redes móveis e corporativas.

## 4. Integração no Frontend
No frontend, configure `VITE_SIGNALING_SERVER_URL` com o endereço do deploy acima. A URL usada pelo cliente deve ser a origem HTTPS do Socket.IO, sem expor qualquer chave Supabase.
