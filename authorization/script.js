import { delay, createInterval, deleteInterval, turnOff, turnOn, points, showCaution } from "/common/commonScript.js";

// Проверяем токен
if (localStorage.getItem("name") && localStorage.getItem("token"))
{
    document.querySelector(".bg").style.display = "flex";
    const tokenIsRightReq = await fetch("https://mirchat.cc.cd/api//checkToken", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: localStorage.getItem("name"),
            token: localStorage.getItem("token")
        })
    });
    const tokenIsRight = await tokenIsRightReq.text();

    if (tokenIsRight == "true")
        window.location.href = "/main/";
}
turnOff(".bg");

// Появление элементов
turnOn("h2", false,  1000, "inline");
turnOn(".authorization", false);

// Скрытие/показ ввода пароля
document.querySelectorAll(".eyes").forEach(eye => eye.onclick = () => 
{
    if (eye.src.endsWith("/images/eye.png"))
    {  
        eye.src = "/images/eyeClosed.png"
        document.querySelector(`#${eye.parentElement.children[0].id}`).type = "text";
    }
    else
    {
        eye.src = "/images/eye.png"
        document.querySelector(`#${eye.parentElement.children[0].id}`).type = "password";
    }
});

// Устанавливаем анимаицю нажатия на кнопки
document.querySelector(".authorization button").onclick = () => buttonResize(document.querySelector(".authorization button"));
document.querySelectorAll(".authorization button")[1].onclick = () => buttonResize(document.querySelectorAll(".authorization button")[1]);

// Уменьшение размера кнопок при начале нажатия кнопки мыши
async function buttonResize(button)
{
    const startSize = button.clientWidth;
    createInterval(button.textContent, 1, () =>
    {
        if (button.className != "small" && button.clientWidth > startSize * 0.85)
        {
            button.style.width = button.clientWidth - 10 + "px";
            button.style.height = button.clientHeight - 1 + "px"; 
            button.style.fontSize = window.getComputedStyle(button).fontSize.slice(0, -2) - 1 + "px";
            return;
        }
        else
            button.className = "small";

        if (button.className == "small" && button.clientWidth < startSize)
        {
            button.style.width = button.clientWidth + 10 + "px";
            button.style.height = button.clientHeight + 1 + "px"; 
            button.style.fontSize = Number(window.getComputedStyle(button).fontSize.slice(0, -2)) + 1 + "px";
        }
        else if (button.className == "small")
        {
            deleteInterval(button.textContent);
            button.className = "";
            turnOff(".authorization");
            if (button.textContent == "Войти")
                turnOn("#formLogIn");
            else
                turnOn("#formSignUp");
        }
    });
}

// Выход на главную страницу авторизации
document.querySelector(".exit").onclick = () => exit("#formLogIn");
document.querySelectorAll(".exit")[1].onclick = () => exit("#formSignUp");
function exit(form)
{
    turnOff(form);
    turnOn(".authorization");
}

// Регистрация
document.querySelector("#signUpButton").onclick = async () =>
{
    const name = document.querySelector("#usernameSignUp").value;
    const password = document.querySelector("#passwordSignUp").value;
    const passwordRepare = document.querySelector("#passwordRepare").value;
    const signUpButton = document.querySelector("#signUpButton");

    // Не пусты ли поля
    if (name == "" || password == "")
    {
        await showCaution("Заполните все поля");
        return;
    }

    // Совпадают ли пароли
    if (password !== passwordRepare)
    {
        await showCaution("Пароли не совпадают");       
        return;
    }
  
    points(signUpButton);
    const answer = await fetch("https://mirchat.cc.cd/api//createUser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: name,
            password: password
        })
    });
    points(signUpButton, true);

    const textAnswer = await answer.text();
    if (answer.status == 201)
    {
        localStorage.setItem("name", name);
        const tokenReq = await fetch("https://mirchat.cc.cd/api//getToken", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: name
            })
        });
        const token = await tokenReq.text();
        localStorage.setItem("token", token);

        turnOff("#formSignUp");
        document.querySelector(".startChatting").children[0].innerHTML = textAnswer;
        turnOn(".startChatting");
    }
    else
        await showCaution(textAnswer);
}

// Вход
document.querySelector("#logInButton").onclick = async () =>
{
    const name = document.querySelector("#usernameLogIn").value;
    const password = document.querySelector("#passwordLogIn").value;
    const logInButton = document.querySelector("#logInButton");

    // Не пусты ли поля
    if (name == "" || password == "")
    {
        await showCaution("Заполните все поля");
        return;
    }

    points(logInButton);
    const answer = await fetch("https://mirchat.cc.cd/api//getUser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: name,
            password: password
        })
    });
    points(logInButton, true);
    
    const answerData = await answer.json();
    if (answer.status == 200)
    {
        localStorage.setItem("name", answerData.name);
        const tokenReq = await fetch("https://mirchat.cc.cd/api//getToken", { 
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: name
            })
        });
        const token = await tokenReq.text();
        localStorage.setItem("token", token);
        
        turnOff("#formLogIn");
        document.querySelector(".startChatting").children[0].innerHTML = answerData.text;
        turnOn(".startChatting");            
    }
    else
        await showCaution(answerData.text);
}

// Начало общения... Сколько всего меня ждёт...
document.querySelector(".startChatting").onclick = async () =>
{
    turnOff(".startChatting");
    turnOff("h2");  
    window.location.href = "/main/";
}