//discord bot imports
require('dotenv').config();
const { default: axios } = require('axios');
const { Client, GatewayIntentBits, MessageActionRow, MessageButton, MessageSelectMenu } = require('discord.js')
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] })

//command function imports
const { getAllAvailableCourts } = require('./getBookings.js')
const { bookCourtSingle30min, bookCourtSingle60min } = require('./booker.js')
const { getDateNow, dateToString, compareTime, getNextTime, timeCollidesWithBooking } = require('./helper.js')

//constant variables
const commandPrefix = "!"
const timeRegex = /^\d{2}:\d{2}$/

const commands = {
  courts: "courts",
  bookSingle30: "bookSingle30",
  bookSingle60: "bookSingle60",
  insult: "insult",
  button: "button",
  help: "help",
  test: "test"
}

let previousCommand

//bot start up
client.on('ready', async () => {
  console.log('bot is ready')
})

client.on('interactionCreate', async (interaction) => {
  if (interaction.customId === 'button_yes') {
    interaction.reply('approved');
  }
  else if (interaction.customId === 'button_no') {
    interaction.reply('canceled');
  }
});

//bot message responses
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.content.startsWith(commandPrefix)) {
    return
  }

  const args = message.content.slice(commandPrefix.length).split(" ")
  const command = args.shift()

  switch (command) {
    case commands.courts:
      await courtsCommand(message, args)
      break
    case commands.bookSingle30:
      await bookSingle30Command(message, args)
      break
    case commands.bookSingle60:
      await bookSingle60Command(message, args)
      break
    case commands.insult:
      insultCommand(message, args)
      break
    case commands.button:
      buttonCommand(message, args)
      break
    case commands.help:
      helpCommand(message, args)
      break
    case commands.test:
      testCommand(message, args)
      break
    default:
      message.reply({
        content: "command unknown",
      })
  }
  previousCommand = { command: command, args: args }
})

async function courtsCommand(message, args) {
  let date = getDateNow()
  let bookings = await getAllAvailableCourts(dateToString(date))
  let fromTime = "09:00"
  let toTime = "20:00"
  let content = []
  content.push("```      │Platz 1│Platz 2│Platz 3│Platz 4│Platz 5│Platz 6│Platz 7│Platz 8│Platz 9│\n")
  do {
    content.push(fromTime + " ")
    for (let i = 0; i < 9; i++) {
      if (timeCollidesWithBooking(fromTime, i, bookings)) {
        content.push("│-------")
      }
      else {
        if (content.length >= 24 && (content[content.length - 11] !== "│-------") && (content[content.length - 22] !== "│-------")) {
          content[content.length - 11] = "│   ·   "
          content.push("│ " + fromTime + " ")
        } else {
          content.push("│ " + fromTime + " ")
        }
      }
    }
    content.push("│\n")
    fromTime = getNextTime(fromTime)
  } while (compareTime(toTime, fromTime) >= 0)
  content.push("```")

  message.reply({
    content: content.join(""),
  })
}

async function bookSingle60Command(message, args) {

  if (args[0] === undefined || args[1] === undefined || !timeRegex.test(args[1]) || parseInt(args[0]) === undefined) {
    message.reply({
      content: "invalid args: use !bookSingle60 court=int fromTime=hh:mm",
    })
    return
  }

  let court = parseInt(args[0])
  let fromTime = args[1]
  let success = await bookCourtSingle60min(court, fromTime)

  if (success) {
    message.reply({
      content: "Successfully booked court " + court + " at " + fromTime,
    })
  }
  else {
    message.reply({
      content: "something went wrong! try again or contact admin to check tokens",
    })
  }
}

async function bookSingle30Command(message, args) {

  if (args[0] === undefined || args[1] === undefined || !timeRegex.test(args[1]) || parseInt(args[0]) === undefined) {
    message.reply({
      content: "invalid args: use !bookSingle30 court=int fromTime=hh:mm",
    })
    return
  }

  let court = parseInt(args[0])
  let fromTime = args[1]
  let success = await bookCourtSingle30min(court, fromTime)

  if (success) {
    message.reply({
      content: "Successfully booked court " + court + " at " + fromTime,
    })
  }
  else {
    message.reply({
      content: "something went wrong!",
    })
  }
}

async function insultCommand(message, args) {
  let data
  await axios.get("https://insult.mattbas.org/api/insult").then((response => {
    data = String(response.data)
  }))
  message.reply({
    content: args[0] + " " + data.charAt(0).toLowerCase() + data.slice(1),
  })
}

function buttonCommand(message, args) {
  let validationMessage = "Do you want to continue"
  let components = [{
    "type": 1,
    "components": [
      {
        "type": 2,
        "label": "Yes",
        "style": 3,
        "custom_id": "button_yes"
      },
      {
        "type": 2,
        "label": "No",
        "style": 4,
        "custom_id": "button_no"
      }
    ]

  }
  ]
  message.reply({
    content: validationMessage,
    components: components
  })
}

function helpCommand(message, args) {
  const allCommands = Object.values(commands)
  message.reply({
    content: allCommands.join(" \n")
  })
}

function testCommand(message, args) {
  message.reply({
    content: "test"
  })
}

function timerTest(message, args) {
  for (let i = 0; i < 100; i++) {
    setTimeout(() => {
      annoyTobiHelper(message, args);
    }, i * 5000);
  }
}


client.login(process.env.CLIENT_TOKEN);