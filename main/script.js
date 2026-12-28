import { turnOff, turnOn, points, showCaution } from "/common/commonScript.js";
import { startTalking, exitChat } from "./talking.js";

// Появление элементов
turnOn(".mainPanel", false, 1000);
turnOn(".chatsContainer", false);

if (!localStorage.getItem("name") || !localStorage.getItem("token"))
    window.location.href = "/authorization/";

// Переключение меню и элементов в главной панели
const usersContainer = document.querySelector(".foundUsersContainer");
let currentActiveMenu = ".chatsContainer";
let lastElement = document.querySelector("li");
lastElement.classList.add("selectedElement");
let canChange = true;
let isChat = false;
document.querySelectorAll("li").forEach(element =>
{   
    element.onclick = async () => 
    {
        if (!canChange)
            return;

        canChange = false;
        lastElement.classList.remove("selectedElement");
        element.classList.add("selectedElement");
        lastElement = element;
        
        if (isChat)
        {
            turnOff(".chatMenu");
            turnOff("#chatTitle");
            turnOff("#newMessage");
            isChat = false;
        }
        else
            turnOff(currentActiveMenu);

        switch (element.innerHTML)
        {
            case "Чаты":
                currentActiveMenu = ".chatsContainer";
                break;
            case "Найти новый":  
                currentActiveMenu = "#searchChatMenu";
                break;
            case "Настройки":
                currentActiveMenu = "#settings";
                break;
        }
        usersContainer.replaceChildren();
        turnOn(currentActiveMenu);
        canChange = true;
    };
});

// Пароль
const passwordReq = await fetch("https://mirchat.cc.cd/api//getPassword", {
    method: "POST",
    headers: { "Content-Type": "application/json" },    
    body: JSON.stringify({
        name: localStorage.getItem("name")
    })
});
export let password = await passwordReq.text();

// Получение чатов
const chatsReq = await fetch("https://mirchat.cc.cd/api//getChats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
        myName: localStorage.getItem("name"),
        password: password
    })
});
const chats = await chatsReq.json();
document.querySelector(".chatsContainer p").remove();
if (chats.length == 0)
{
    const noChat = document.createElement("p");
    noChat.innerText = "Чатов пока нет";
    noChat.style.opacity = 0;
    document.querySelector(".chatsContainer").appendChild(noChat);
    turnOn(".chatsContainer p");   
}
else  
    document.querySelector(".chatsContainer").classList.add("loadChatsContainer");

chats.forEach(chat =>
{
    const chatElement = document.createElement("div");
    chatElement.classList.add("chat");
    const chatTitle = document.createElement("h4");
    chatTitle.innerText = chat.name1 || chat.name2;
    chatElement.appendChild(chatTitle);
    const lastMessage = document.createElement("p");
    lastMessage.innerText = chat.lastMessage;
    chatElement.appendChild(lastMessage);
    document.querySelector(".chatsContainer").appendChild(chatElement);
    chatElement.style.opacity = 0;
    chatElement.id = "chat" + document.querySelectorAll(".chat").length;
    turnOn("#" + chatElement.id, false);
});

// Выбор чата
document.querySelectorAll(".chat").forEach(chat =>
{
    chat.onclick = () =>
    {
        isChat = true;
        document.querySelector("#chatTitle h2").innerText = chat.children[0].innerText;
        turnOff(".chatsContainer");
        turnOn(".chatMenu");
        turnOn("#chatTitle", false);
        turnOn("#newMessage", false);
        startTalking();
    }
});

/* Данные в настройках */
let settingName = document.querySelector("#settingName");
let settingPassword = document.querySelector("#settingPassword");
settingName.innerText = localStorage.getItem("name");
for (let i = 0; i < password.length; i++)
    settingPassword.innerText += "*";

// Показ/скрытие пароля
const eye = document.querySelector("#eye");
eye.onclick = () =>
{
    if (!eye.src.includes("Closed"))
    {
        eye.src = "/images/eyeClosed.png";
        settingPassword.innerText = password;
    }
    else
    {
        eye.src = "/images/eye.png";
        settingPassword.innerText = "";
        for (let i = 0; i < password.length; i++)
            settingPassword.innerText += "*";
    }
};

// Изменение имени
const editName = document.querySelector(".edit");
editName.onclick = async () =>
{
    if (editName.src.includes("edit"))
    {
        editName.src = "/images/check.png";
        let newSettingName = document.createElement("input");
        newSettingName.value = settingName.innerText;
        newSettingName.placeholder = "Новое имя";
        newSettingName.id = "settingName";
        settingName.replaceWith(newSettingName);
        settingName = newSettingName;
    }
    else
    {
        let answer = 1;
        if (settingName.value != localStorage.getItem("name"))
        {
            points(editName);
            answer = await fetch("https://mirchat.cc.cd/api//updateName", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: localStorage.getItem("name"),
                    newName: settingName.value
                })
            });
            points(editName, true);
        }

        if (answer || answer.status == 200)
        {
            editName.src = "/images/edit.png";
            let newSettingName = document.createElement("p");
            newSettingName.innerText = settingName.value;
            localStorage.setItem("name", settingName.value);
            newSettingName.id = "settingName";
            settingName.replaceWith(newSettingName);
            settingName = newSettingName;   
        }
        else
            showCaution(await answer.text());
    }
}

// Изменение пароля
const editPassword = document.querySelectorAll(".edit")[1];
editPassword.onclick = async () =>
{   
    if (editPassword.src.includes("edit"))
    {
        editPassword.src = "/images/check.png";
        eye.hidden = true;

        let newSettingPassword = document.createElement("input");
        newSettingPassword.value = password;
        newSettingPassword.placeholder = "Новый пароль";
        newSettingPassword.id = "settingPassword";
        settingPassword.replaceWith(newSettingPassword);
        settingPassword = newSettingPassword;
    }
    else
    {
        if (settingPassword.value != password)
        {
            points(editPassword);
            await fetch("https://mirchat.cc.cd/api//updatePassword", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    password: settingPassword.value,
                    name: localStorage.getItem("name")
                })
            });
            points(editPassword, true);
        }

        editPassword.src = "/images/edit.png";
        eye.src = "/images/eyeClosed.png";
        eye.hidden = false;
        let newSettingPassword = document.createElement("p");
        newSettingPassword.innerText = settingPassword.value;
        newSettingPassword.id = "settingPassword";
        settingPassword.replaceWith(newSettingPassword);
        settingPassword = newSettingPassword;  
        password = settingPassword.innerText;
    }
};

// Выйти из аккаунта
document.querySelector("#exitAccount").onclick = () =>
{
    document.querySelector(".bg").style.display = "inline";
    document.querySelector(".cautionMenus").style.display = "flex";
};
document.querySelector(".cautionMenusButtons").children[0].onclick = () =>
{
    document.querySelector(".bg").style.display = "none";
    document.querySelector(".cautionMenus").style.display = "none";
};
document.querySelector(".cautionMenusButtons").children[1].onclick = () =>
{
    localStorage.removeItem("name");
    localStorage.removeItem("token");
    window.location.href = "/authorization/";
};

// Найти чат
const findButton = document.querySelector("#find");
findButton.onclick = async () =>
{
    const name = document.querySelector("#searchNameInput").value;
    if (!name)
    {
        showCaution("Введите имя");
        return;
    }

    usersContainer.replaceChildren();
    usersContainer.style.opacity = 0;
    
    points(findButton);
    const users = await (await fetch(`https://mirchat.cc.cd/api//findUser`, {
        headers: { "Content-Type": "application/json" },
        method: "POST",
        body: JSON.stringify({
            name: name,
            myName: localStorage.getItem("name")
        })
    })).json();
    points(findButton, true);

    if (users.textException)
    {
        showCaution(users.textException);
        return;
    }
    if (users.names.length == 0)
    {
        const notFoundText = document.createElement("p");
        notFoundText.innerHTML = "Никого не нашлось :(";
        usersContainer.appendChild(notFoundText);
    }

    users.names.forEach(foundUser => 
    {
        const foundUserElement = document.createElement("div");
        foundUserElement.classList.add("foundUsers");
        foundUserElement.innerText = foundUser.name;
        foundUserElement.onclick = () => 
        {
            isChat = true;
            document.querySelector("#chatTitle h2").innerText = foundUserElement.innerText;
            turnOff("#searchChatMenu");
            turnOn(".chatMenu");
            turnOn("#chatTitle", false);
            turnOn(".newMessage", false);
            startTalking();
        };
        document.querySelector(".foundUsersContainer").appendChild(foundUserElement);
    });
    turnOn(".foundUsersContainer");
}
