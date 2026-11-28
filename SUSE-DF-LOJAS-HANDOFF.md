# SUSE-DF — preparação para Google Play e App Store

## O que foi preparado

- Aplicação Capacitor mantida como aplicação web empacotada; não é Expo.
- Estrutura iOS criada em `apps/web/ios`.
- Identificador preservado: `com.suse.df`.
- Nome preservado: `SUSE DF`.
- Android existente preservado em `apps/web/android`.
- Dependências Capacitor alinhadas na versão `8.6.3`.
- Versão nativa inicial: `1.0.0`, com `versionCode`/`CURRENT_PROJECT_VERSION` `1`.
- Permissões nativas preparadas para microfone, localização, câmara e notificações Android.
- Ícone oficial aplicado sem alterar o original enviado pelo utilizador.
- Splash iOS actualizado com o branding SUSE-DF.
- Os perfis de administração, supervisor, operador e restantes perfis de gestão continuam a ser acessos web; não foram transformados em fluxos móveis.

## Ficheiros principais

- `apps/web/ios/` — projecto iOS Capacitor.
- `apps/web/android/` — projecto Android Capacitor.
- `apps/web/ios/App/App/Info.plist` — descrições de permissões iOS.
- `apps/web/android/app/src/main/AndroidManifest.xml` — permissões Android.
- `apps/web/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` — ícone iOS 1024×1024.
- `apps/web/android/app/src/main/res/drawable-nodpi/suse_icon.png` — fonte do adaptive icon Android.
- `apps/web/resources/icon.png` — fonte do ícone para regenerações futuras.
- `apps/web/public/suse-icon.png` — cópia web do branding.
- `apps/web/package.json` e `apps/web/package-lock.json` — Capacitor 8.6.3 alinhado.

O original `SUSEICON.png` permanece em `/home/ubuntu/upload/SUSEICON.png` e não foi sobrescrito.

## Build local de preparação

Na raiz do repositório:

```bash
npm run build
```

Na pasta `apps/web`, depois de alterar o frontend:

```bash
npm install
npm run build
npx cap sync android
npx cap sync ios
```

O build web e o `cap sync` são verificações de preparação. O Sandbox não substitui um macOS com Xcode nem uma máquina Android configurada para assinar releases.

## Android — gerar o pacote da Play Store

1. Abrir `apps/web/android` no Android Studio.
2. Confirmar `applicationId com.suse.df`, versão `1.0.0` e `versionCode 1`.
3. Criar uma keystore de produção e guardá-la fora do repositório.
4. Configurar `signingConfig` de release por variáveis seguras ou pelo gestor de credenciais do Android Studio.
5. Gerar **Android App Bundle (.aab)** em `Build > Generate Signed Bundle / APK > Android App Bundle`.
6. Criar a aplicação no Google Play Console e carregar o `.aab` no teste interno antes da produção.
7. Preencher ficha da loja, classificação etária, política de privacidade, segurança dos dados e declaração de uso do microfone/localização.

Não inserir passwords, ficheiros `.jks`, tokens Play Console ou chaves JSON no GitHub.

## iOS — gerar para TestFlight/App Store

1. Abrir `apps/web/ios/App/App.xcworkspace` no macOS com Xcode.
2. Seleccionar o target `App` e confirmar Bundle Identifier `com.suse.df`.
3. Seleccionar uma equipa Apple Developer válida e activar assinatura automática ou configurar certificados/provisioning profiles.
4. Confirmar a versão `1.0.0` e build `1`.
5. Testar num iPhone físico, sobretudo microfone, localização, notificações, bloqueio do ecrã e perda de rede.
6. Usar `Product > Archive`, validar o archive e fazer upload para App Store Connect.
7. Distribuir primeiro via TestFlight; depois preencher ficha, privacidade, classificação etária e submeter para revisão.

São necessários: conta Apple Developer, equipa/Team ID, certificado de distribuição e acesso App Store Connect. Não foram fornecidos nesta fase.

## Permissões e funcionamento em segundo plano

As descrições nativas foram preparadas para explicar o uso de microfone e localização. A configuração de background não significa, por si só, que a WebView consiga manter reconhecimento de voz ininterrupto com o telefone bloqueado.

Para cumprir Android e iOS de forma robusta, o monitoramento de voz bloqueado/segundo plano ainda precisa de um serviço nativo real, com ciclo de vida, notificação persistente no Android e uma sessão de áudio compatível no iOS. A actual correcção web mantém o monitoramento durante a jornada activa quando a WebView permanece disponível, mas não deve ser apresentada na ficha da loja como garantia de reconhecimento contínuo com a aplicação terminada ou suspensa.

As permissões `FOREGROUND_SERVICE_*` Android foram preparadas para a futura implementação nativa, mas nenhum serviço foreground nativo foi inventado nesta alteração. A permissão de localização em segundo plano não foi declarada, pois só deve ser adicionada quando existir uma implementação que realmente a utilize e uma justificação compatível com a política da Play Store.

## Próximos passos obrigatórios antes da publicação

- Criar e guardar as credenciais de assinatura Android e Apple.
- Implementar/testar o serviço nativo de áudio/localização em background, se o requisito de telefone bloqueado for obrigatório.
- Validar o texto de privacidade e o consentimento de microfone/localização com a entidade responsável.
- Testar login de condutor e passageiro em aparelhos reais; manter administração e gestão na web.
- Completar fichas das duas lojas e políticas de privacidade.
- Incrementar `versionCode` e `CURRENT_PROJECT_VERSION` a cada nova submissão.

Esta preparação não significa que a aplicação já esteja publicada. Publicação só ocorre depois de assinatura, upload para as consolas, revisão e aprovação das lojas.

## Monitorização nativa em segundo plano — implementação iniciada

Foi acrescentado um bridge Capacitor `VoiceEmergency` nos dois targets:

- Android: `VoiceEmergencyPlugin.java` e `VoiceMonitorService.java`, com foreground service `microphone|location`, notificação persistente, reconhecimento nativo reiniciável, localização e envio directo da emergência para a Edge Function.
- iOS: `VoiceEmergencyPlugin.swift`, `VoiceMonitorCoordinator.swift` e `MainViewController.swift`, com `AVAudioSession`, `AVAudioEngine`, `SFSpeechRecognizer`, `CLLocationManager` e envio nativo.
- Web: `useNativeVoiceMonitoring.js` e `NativeVoiceEmergencyService.js`; em Android/iOS o listener Web Speech deixa de abrir o microfone para evitar dois capturadores. No browser normal, o fallback web permanece activo.
- Backend: `backend/native_voice_idempotency.sql` acrescenta `client_event_id`; a Edge Function encaminha `client_event_id` e `detector_version` e mantém fallback temporário para a RPC antiga.

Esta primeira versão nativa usa os reconhecedores nativos Android/iOS atrás de uma API substituível. Não deve ainda ser submetida às lojas como detector local definitivo: é necessário validar precisão, consumo, permissões, token em armazenamento protegido (Keystore/Keychain), fila offline persistente e comportamento após force-quit. O reconhecimento nativo também pode processar voz através do serviço do sistema, pelo que a política de privacidade e os textos de consentimento precisam de ser actualizados.

O SQL `backend/native_voice_idempotency.sql` deve ser aplicado no Supabase antes de publicar a Edge Function actualizada.
