const { Client, GatewayIntentBits, EmbedBuilder, ChannelType } = require('discord.js');
const fs = require('fs'); // هادا هو اللي غايحفظ لينا البيانات

const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ] 
});

const ownerID = '1328012315525906454'; 
let matches = []; 
let dailyClaimed = new Set();

// --- دالة تحميل البيانات من الملف ---
let economy = {};
if (fs.existsSync('./database.json')) {
    economy = JSON.parse(fs.readFileSync('./database.json', 'utf8'));
}

// --- دالة حفظ البيانات فـ الملف ---
function saveDB() {
    fs.writeFileSync('./database.json', JSON.stringify(economy, null, 4));
}

client.on('ready', () => {
    console.log(`✅ البوت الإمبراطوري شغال وكولشي كيتسيف فـ database.json!`);
});

client.on('messageCreate', async message => {
    if (message.author.bot || !message.guild) return;

    const userId = message.author.id;
    if (!economy[userId]) economy[userId] = { coins: 100, xp: 0, level: 1 };
    const userData = economy[userId];
    const args = message.content.split(' ');
    const command = args[0].toLowerCase();

    // دالة الرتب (نفس الكود السابق مع إضافة الحفظ)
    const assignRole = async (member, level) => {
        let roleName = ""; let roleColor = ""; let bonus = 0;
        if (level >= 20) { roleName = "أسطورة الكازينو 👑"; roleColor = "#ff0000"; bonus = 50000; }
        else if (level >= 10) { roleName = "بروفيسور 🧠"; roleColor = "#9b59b6"; bonus = 10000; }
        else if (level >= 5) { roleName = "قمار حريف ⚡"; roleColor = "#3498db"; bonus = 2000; }
        else return;

        try {
            let role = message.guild.roles.cache.find(r => r.name === roleName);
            if (!role) role = await message.guild.roles.create({ name: roleName, color: roleColor });
            if (!member.roles.cache.has(role.id)) {
                await member.roles.add(role);
                userData.coins += bonus;
                saveDB(); // حفظ بعد الجائزة
                message.channel.send(`✨ **${member.user.username}** خديتي بونوس **${bonus}** كوين!`);
            }
        } catch (e) { console.log(e); }
    };

    const addXP = async (amount) => {
        userData.xp += amount;
        let nextLevelXP = userData.level * 1000; 
        while (userData.xp >= nextLevelXP) {
            userData.level++;
            userData.xp -= nextLevelXP;
            nextLevelXP = userData.level * 1000;
            message.channel.send(`🎊 مبروك ليفل **${userData.level}**!`);
            await assignRole(message.member, userData.level);
        }
        saveDB(); // حفظ بعد زيادة XP
    };

    // 1. أمر المحفظة (نفس الكود مع تصحيح بسيط)
    if (command === '!coin') {
        const target = message.mentions.users.first() || message.author;
        const targetData = economy[target.id] || { coins: 0, xp: 0, level: 1 };
        let rank = targetData.level >= 20 ? "أسطورة 👑" : targetData.level >= 10 ? "بروفيسور 🧠" : targetData.level >= 5 ? "حريف ⚡" : "مبتدئ 👶";

        const coinEmbed = new EmbedBuilder()
            .setColor('#f1c40f')
            .setAuthor({ name: `محفظة ${target.username}`, iconURL: target.displayAvatarURL() })
            .setThumbnail(target.displayAvatarURL())
            .addFields(
                { name: '💰 الكوينز', value: `\`${targetData.coins}\``, inline: true },
                { name: '⭐ المستوى', value: `\`Lvl ${targetData.level}\``, inline: true },
                { name: '🏅 الرتبة', value: rank }
            );
        return message.reply({ embeds: [coinEmbed] });
    }

    // 2. أمر Slots مع الحفظ الأوتوماتيكي
    if (command === '!slots') {
        const bet = parseInt(args[1]);
        if (!bet || bet < 200) return message.reply("⚠️ المينيموم 200!");
        if (bet > userData.coins) return message.reply("💸 ما عندكش الصرف!");

        const emojis = ["🍎", "🍇", "7️⃣", "💎"];
        const a = emojis[Math.floor(Math.random() * emojis.length)];
        const b = emojis[Math.floor(Math.random() * emojis.length)];
        const c = emojis[Math.floor(Math.random() * emojis.length)];
        
        if (a === b && b === c) {
            let mult = (a === "💎") ? 10 : 5;
            userData.coins += bet * mult;
            await addXP(100);
        } else {
            userData.coins -= bet;
            await addXP(20);
        }
        saveDB(); // حفظ النتيجة ديما
        message.reply(`**[ ${a} | ${b} | ${c} ]**`);
    }

    // أوامر المعلم
    if (command === '!give' && userId === ownerID) {
        userData.coins += parseInt(args[1]);
        saveDB();
        return message.reply("💸 تم الحفظ!");
    }

    if (command === '!givexp' && userId === ownerID) {
        await addXP(parseInt(args[1]));
        saveDB();
        return message.reply("⭐ تم الحفظ!");
    }
});

client.login('MTQ4ODk2NjM1MzI2MzEzMjY4Mw.G3VwBW.81NNIbsK_qI2AImez_D0seRR-EBXjhJJjxLIJY');
