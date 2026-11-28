# Actualização do ícone SUSE-DF

Copie o conteúdo deste arquivo para a raiz do repositório do GitHub, mantendo exactamente os caminhos das pastas.

Ficheiros incluídos:

- `apps/web/public/suse-icon.png` — novo ícone oficial.
- `apps/web/index.html` — favicon e apple-touch-icon.
- `apps/web/src/components/branding/SuseBrandMark.jsx` — componente comum do branding.
- Páginas de início, login e painéis autenticados actualizadas para utilizar o novo ícone.

Depois de copiar os ficheiros:

```bash
npm run build
git add apps/web/index.html apps/web/public/suse-icon.png apps/web/src/components/branding apps/web/src/pages/RoleSelection.jsx apps/web/src/pages/Login.jsx apps/web/src/pages/professional/Login.jsx apps/web/src/pages/professional/Dashboard.jsx apps/web/src/pages/AdminDashboard.jsx apps/web/src/pages/driver/Dashboard.jsx apps/web/src/pages/passenger/Dashboard.jsx
git commit -m "Aplicar novo icone SUSE-DF no frontend"
git push origin main
```

Não altere o nome `suse-icon.png` e não coloque neste repositório passwords, tokens, keystores, certificados Apple ou ficheiros `.env`.
