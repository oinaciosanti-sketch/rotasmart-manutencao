# V9.0 Beta 5.1 — Notify Push

Requer Beta 5.0.3 em funcionamento. Antes de subir estes arquivos, siga o pacote separado de configuração do Supabase. Não suba chaves privadas nem o código Deno no repositório Next.js. A única nova variável pública da Vercel é NEXT_PUBLIC_RS_VAPID_PUBLIC_KEY. Sem ela, os avisos internos continuam funcionando.

Sem cache offline: o service worker serve apenas para Web Push. As regras de rotas, carteira, estoque e execução permanecem iguais. As alterações nos componentes existentes, além da interface de push, são a indicação de versão, manifesto e desvinculação no logout.

Teste local: sintaxe TypeScript, service worker e manifesto; worker tipado isoladamente; assinatura ES256 e criptografia AES128GCM validadas em simulação local com receptor e HTTP fictícios. SQL real, Next build completo e entrega por navegador ainda pendentes.
