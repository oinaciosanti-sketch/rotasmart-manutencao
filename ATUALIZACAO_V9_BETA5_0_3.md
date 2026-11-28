# RotaSmart V9.0 Beta 5.0.3 — Visual Polish
Base: Beta 5.0.2 + Notify Upgrade.
1. Faça backup da carteira e do banco.
2. Execute RotaSmart_V9.0_Beta5.0.3_Banco.sql integralmente no Supabase.
3. Envie os arquivos da pasta app à branch v9-online, mantendo a estrutura.
4. Aguarde o deployment Ready e teste com dados fictícios.

Mudanças: diálogo acessível personalizado (sem endereço do navegador) nas confirmações dos arquivos atualizados; confirmação de envio; título e filial no portal técnico; metadados estruturados para novos avisos; ícones e cores por evento. Preferências e limpeza de notificações preservadas.
O SQL adiciona colunas e triggers de apresentação; preenche metadados de chamados aguardando início quando localizados na carteira. Não modifica estados, saldos, sequência ou relatórios. Avisos antigos mantêm o texto original; histórico sem título usa descrição como fallback. Outros componentes não incluídos podem manter confirmações nativas. Não inclui Web Push.
Validação: transpile TypeScript sem diagnóstico sintático. Build completo, SQL real e testes de interação pendentes.
