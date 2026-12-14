// Mostra o endereço que o tablet deve abrir (IP deste computador na rede Wi-Fi).
const os = require('os');
const ips = Object.values(os.networkInterfaces()).flat()
  .filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
console.log('\n  ┌──────────────────────────────────────────────────────────');
console.log('  │ residua COLETOR · no tablet (mesma rede Wi-Fi), abra no Chrome:');
for (const ip of ips.length ? ips : ['IP-DO-COMPUTADOR']) console.log(`  │   https://${ip}:3001`);
console.log('  │ O painel do gestor (residua-admin) precisa estar rodando: npm run dev');
console.log('  │ Aviso de "conexão não particular" no tablet: Avançado > Continuar');
console.log('  └──────────────────────────────────────────────────────────\n');
