const { Telegraf } = require('telegraf');
const axios = require('axios');

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error('❌ ERROR: TELEGRAM_BOT_TOKEN no configurado en Railway');
  process.exit(1);
}

const bot = new Telegraf(token);

bot.start((ctx) => {
  ctx.reply('🤖 Bot Crypto Analyzer\n\n/analyze <wallet>\n/help');
});

bot.help((ctx) => {
  ctx.reply(`
📊 Análisis de Wallets USDT

Comandos:
/analyze <address> - Analizar wallet
/help - Esta ayuda

Ejemplo:
/analyze TKwKqhX1JABXoQG3DmJb2CTjhGLuwm9kFm
  `);
});

bot.command('analyze', async (ctx) => {
  const address = ctx.message.text.split(' ')[1];
  
  if (!address) {
    return ctx.reply('❌ Uso: /analyze <wallet_address>');
  }

  await ctx.reply('🔍 Analizando wallet...');

  try {
    const response = await axios.get(
      `https://apilist.tronscan.org/api/accountv2`,
      { params: { address }, timeout: 10000 }
    );

    const data = response.data?.data || {};
    const txCount = data.transactionCount || 0;
    const balance = (data.balance || 0) / 1e6;
    const age = data.latestOpex 
      ? Math.floor((Date.now() - data.latestOpex) / (1000 * 60 * 60 * 24))
      : 0;

    let riskLevel = '🟢 LOW';
    let riskScore = 20;

    if (age < 7) {
      riskLevel = '🟠 HIGH';
      riskScore = 65;
    } else if (txCount < 3) {
      riskLevel = '🟡 MEDIUM';
      riskScore = 40;
    }

    const message = `
📊 ANÁLISIS DE WALLET

Dirección: \`${address}\`

🎯 RIESGO
Nivel: ${riskLevel}
Score: ${riskScore}/100

📈 DATOS
Balance TRX: ${balance.toFixed(2)}
Transacciones: ${txCount}
Edad: ${age} días

${riskScore < 40 ? '✅ ACEPTA' : riskScore < 60 ? '⚠️ REVISA' : '❌ RECHAZA'}
    `;

    await ctx.reply(message);
  } catch (error) {
    ctx.reply('❌ Error: ' + error.message);
  }
});

bot.on('message', (ctx) => {
  const text = ctx.message?.text || '';
  if (!text.startsWith('/')) {
    ctx.reply(`💡 Intenta: /analyze ${text}`);
  }
});

bot.launch();
console.log('✅ Bot corriendo en Railway...');
