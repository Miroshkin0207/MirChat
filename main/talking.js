import { password } from "./script.js";
import { turnOn, turnOff, points } from "/common/commonScript.js";
// Отслеживание нажатий клавиш
const sendButton = document.querySelector("#sendButton");
sendButton.onclick = () => send();
let shiftOn = false;
document.addEventListener("keydown", event =>
{
    if (event.key == "Shift")
        shiftOn = true;
    else if (event.key == "Enter" && !shiftOn)
        send();
});
document.addEventListener("keyup", event =>
{
    if (event.key == "Shift")
        shiftOn = false;
});

// Создание элемента сообщения
let numberMessage = 1;
async function createMessage(text, who = "my")
{
    const container = document.createElement("div");
    container.className = who + "MessageContainer";
    const messageElement = document.createElement("div");
    messageElement.className = who + "Message";
    const textElement = document.createElement("p");
    textElement.innerText = text;
    messageElement.appendChild(textElement);
    container.appendChild(messageElement);
    container.style.opacity = 0;
    document.querySelector(".chatMenu").appendChild(container);
    container.id = "message" + numberMessage;
    turnOn("#" + container.id);
    numberMessage++;
}

// Создание чата
async function createChat()
{
    await fetch("https://mirchat.cc.cd/api//createChat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            myName: localStorage.getItem("name"),
            yourName: document.querySelector("#chatTitle h2").innerHTML,
            password: password
        })
    });
    const chatsContainer = document.querySelector(".chatsContainer");
    if (chatsContainer.children[0].className != "chat")
    {
        document.querySelector(".chatsContainer").classList.add("loadChatsContainer");
        chatsContainer.children[0].remove();
    }

    const chatElement = document.createElement("div");
    chatElement.classList.add("chat");
    const chatTitle = document.createElement("h2");
    chatTitle.innerText = document.querySelector("#chatTitle h2").innerText;
    chatElement.appendChild(chatTitle);
    chatsContainer.appendChild(chatElement);
}

// Отправка
async function send()
{      
    const input = document.querySelector("#inputMessage");
    event.preventDefault();
    const text = input.value;
    input.value = "";
    if (text != "")
        createMessage(text);
  
    let answer;
    if (text != "")
    {
        answer = fetch("https://mirchat.cc.cd/api//send", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                myName: localStorage.getItem("name"),
                yourName: document.querySelector("#chatTitle h2").innerHTML,
                password: password,
                text: text
            })
        });
        if (answer.status == 404)
            window.location.reload();
    }

    for (let i = 0; i < document.querySelector(".chatsContainer").children.length; i++)
    {
        let chat = document.querySelector(".chatsContainer").children[i];
        if (chat.children[0].innerText == document.querySelector("#chatTitle h2").innerHTML)
            chat.children[1].innerText = text;
    }
}

// Получаем сообщения
async function getAllMessages()
{
    points(sendButton);
    const messagesReq = await fetch("https://mirchat.cc.cd/api//getAllMessages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            myName: localStorage.getItem("name"),
            yourName: document.querySelector("#chatTitle h2").innerHTML,
            password: password
        })
    });

    let messages = await messagesReq.json();
    if (messages.isNotFound)
    {
        await createChat();
        points(sendButton, true);
        return;
    }
    messages.forEach(message =>
    {
        let who = message.name == localStorage.getItem("name") ?
        "my" : "your";
        createMessage(message.text, who);
    });
    points(sendButton, true);
}

async function getHerMessages()
{
    const herMessagesCount = document.querySelectorAll(".yourMessage").length;
    const messagesReq = await fetch(`https://mirchat.cc.cd/api//getHerMessages/${herMessagesCount}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            myName: localStorage.getItem("name"),
            yourName: document.querySelector("#chatTitle h2").innerHTML,
            password: password
        })
    });

    let messages = await messagesReq.json();
    for (let i = 0; i < messages.length; i++)
    {
        // Добавляем найденные сообщения в чат
        createMessage(messages[i].text, "your");
        
        // Меняем последнее сообщение в главном меню
        if (i == messages.length - 1)
        {
            for (let j = 0; j < document.querySelector(".chatsContainer").children.length; j++)
            {
                let chat = document.querySelector(".chatsContainer").children[j];
                if (chat.children[0].innerText == document.querySelector("#chatTitle h2").innerHTML)
                {
                    if (!chat.children[1])
                        chat.appendChild(document.createElement("p"));
                    chat.children[1].innerText = messages[i].text;
                    break;
                }
            }
        }        
    }
}

export let getHerMessagesInterval;
export async function startTalking()
{
    await getAllMessages();
    getHerMessagesInterval = setInterval(getHerMessages, 2500);
}

// Прокручивание
document.querySelector(".chatMenu").addEventListener("touchstart", () =>
{
    document.querySelector("body").style.overflow = "hidden";
});

// Выйти из чата
export async function exitChat()
{
    clearInterval(getHerMessagesInterval);
    points(sendButton, true);
    turnOff(".chatMenu");
    turnOff("#chatTitle");
    turnOff("#newMessage");
    while (document.querySelector(".chatMenu").children.length > 0)
        document.querySelector(".chatMenu").children[0].remove();
    numberMessage = 1;
    document.querySelector(".mainPanel").children[0].click();
}
document.querySelector("#chatTitle button").onclick = exitChat;
