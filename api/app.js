const express = require("express"); const path = require("path");
const cors = require("cors");
const db = require("./dbScript.js");

const app = express();
app.use(express.json());

const root = path.join(__dirname, "..");
app.get("/", (req, res) => res.redirect("/main/"));
app.use(express.static(root));

const corsOptions = {
    origin: "*",
    allowedHeaders: "Content-Type"
};
app.use(cors(corsOptions));

process.on("unhandledRejection", reason =>
{
    if (reason?.cause?.code == "ECONNRESET" || reason?.code == "ECONNRESET")
    {
        res.status(500).send();
        return;
    }
});

app.post("/api/createUser", async (req, res) => {   
    try
    {
        const data = req.body;
        await db.execute({sql: `INSERT INTO users(nameLower, password, name)
        VALUES(?, ?, ?);`,
        args: [data.name.toLowerCase(), data.password.toLowerCase(), data.name]});
        res.status(201).send("Вы успешно зарегистрировались!");
    }
    catch (exception)
    {
        if (exception.message.includes("UNIQUE"))
            res.status(409).send("Такое имя уже существует");
        else
            res.status(500).send("Непредвиденная ошибка");
    }   
});

app.post("/api/getUser", async (req, res) => 
{   
    try
    {
        const data = req.body;
        const user = (await db.execute({sql: `SELECT * FROM users WHERE nameLower = ? AND password = ?;`,
            args: [data.name.toLowerCase(), data.password.toLowerCase()]})).rows[0];

        if (user)
            res.status(200).json({text: "Вы успешно вошли!", name: user.name});        
        else
            res.status(401).json({text: "Неверное имя или пароль"});
    }
    catch
    {
        res.status(500).json({text: "Непредвиденная ошибка"});
    }   
});

app.patch("/api/updateName", async (req, res) =>
{
    const name = req.body.name;
    const newName = req.body.newName;
    try
    {
        await db.execute({sql: `UPDATE users SET name = ?, nameLower = ? WHERE nameLower = ?;`,
            args: [newName, newName.toLowerCase(), name.toLowerCase()]});
        await db.execute({sql: `UPDATE chats SET name1 = ? WHERE name1 = ?`,
            args: [newName, name]});
        await db.execute({sql: `UPDATE chats SET name2 = ? WHERE name2 = ?`,
            args: [newName, name]});
        await db.execute({sql: `UPDATE messages SET name = ? WHERE name = ?`,
            args: [newName, name]});
        res.status(200).send();
    }
    catch (exception)
    {
        if (exception.message.includes("UNIQUE"))
            res.status(409).send("Такое имя уже существует");
        else
            res.status(500).send("Непредвиденная ошибка");
    }
});

app.post("/api/getPassword", async (req, res) =>
{
    const password = (await db.execute({sql: `SELECT password FROM users 
        WHERE nameLower = ?;`,
    args: [req.body.name.toLowerCase()]})).rows[0];
    res.status(200).send(password.password);
});

app.patch("/api/updatePassword", async (req, res) =>
{
    const name = req.body.name;
    const password = req.body.password;
    try
    {
        await db.execute({sql: `UPDATE users SET password = ? WHERE nameLower = ?;`,
        args: [password.toLowerCase(), name.toLowerCase()]});;
        res.status(200).send();
    }
    catch (exception)
    {
        res.status(500).send("Непредвиденная ошибка");
    }
});

app.post("/api/findUser", async (req, res) =>
{
    try
    {
        const name = req.body.name.toLowerCase();
        const myName = req.body.myName.toLowerCase();
        let users = {
        names: (await db.execute({sql: `SELECT name FROM users 
            WHERE nameLower LIKE ? AND nameLower <> '${myName}'`,
        args: [String.raw`%${name}%`]
        })).rows
        };
        res.status(200).json(users);
    }
    catch
    {
        res.json({textException: "Непредвиденная ошибка"});
    }
});

function getToken(length = 15)
{
    let password = "";
    let myArray = new Uint8Array(length);
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    crypto.getRandomValues(myArray);

    let i = 0;
    while (i < length)
    {        
        password += chars[myArray[i] % 62];
        i++;
    }
    return password;
}

async function checkPassword(data)
{
    const isRightPassword = (await db.execute({sql: `SELECT password FROM users
        WHERE nameLower = ? AND password = ?;`,
    args: [data.myName.toLowerCase(), data.password.toLowerCase()]})).rows[0];  
    return isRightPassword == undefined;
}

app.post("/api/getToken", async (req, res) =>
{
    const token = getToken();
    await db.execute({sql: `UPDATE users SET token = '${token}'
    WHERE nameLower = ?;`,
        args: [req.body.name.toLowerCase()]
    });   
    res.status(200).send(token);   
});

app.post("/api/checkToken", async (req, res) =>
{
    const tokenIsRight = (await db.execute({sql: `SELECT * FROM users
        WHERE nameLower = ? AND token = ?;`,
    args: [req.body.name.toLowerCase(), req.body.token]})).rows[0];
    
    if (tokenIsRight)
        res.status(200).send(true);
    else        
        res.status(401).send(false);
});

app.post("/api/getChats", async (req, res) =>
{
    const data = req.body;
    if (!checkPassword(data))
        return;

    const chats1 = (await db.execute({sql: `SELECT name1, lastMessage FROM chats
        WHERE name2 = ?;`,
        args: [data.myName]})).rows;
    const chats2 = (await db.execute({sql: `SELECT name2, lastMessage FROM chats
         WHERE name1 = ?;`,
        args: [data.myName]})).rows;
    const chats = chats1.concat(chats2);
    res.status(200).json(chats);
});

app.post("/api/createChat", async (req, res) =>
{
    const data = req.body;   
    if (!checkPassword(data))
        return;

    const chat = (await db.execute({sql: `SELECT * FROM chats
        WHERE (name1 = ? AND name2 = ?) OR (name1 = ? AND name2 = ?);`,
    args: [data.myName, data.yourName,
        data.yourName, data.myName]})).rows[0];      
    if (chat != undefined)
    {
        res.status(409).send();   
        return;
    }

    await db.execute({sql: `INSERT INTO chats(token, name1, name2)
        VALUES('${getToken(8)}', ?, ?);`,
    args: [data.myName, data.yourName]});
    res.status(201).send();
});

app.post("/api/send", async (req, res) =>
{
    const data = req.body;   
    if (!checkPassword(data))
        return;
    
    const chat = (await db.execute({sql: `SELECT token FROM chats
        WHERE (name1 = ? AND name2 = ?) OR (name1 = ? AND name2 = ?);`,
    args: [data.myName, data.yourName, data.yourName, data.myName]})).rows[0];
    if (!chat)
    {
        res.status(404).send();
        return;
    }
    
    const token = chat.token;
    await db.execute({sql: `INSERT INTO messages(token, number, name, text)
        VALUES('${token}', (SELECT COALESCE(MAX(number), 0) FROM messages WHERE token = '${token}' AND name = ?) + 1, ?, ?);`,
        args: [data.myName, data.myName, data.text]});

    res.status(200).send();

    await db.execute({sql: `UPDATE chats SET lastMessage = ? WHERE token = '${token}'`,
    args: [data.text]});
});

app.post("/api/getAllMessages", async (req, res) =>
{
    const data = req.body;   
    if (!checkPassword(data))
        return;

    const chat = (await db.execute({sql: `SELECT token FROM chats 
        WHERE (name1 = ? AND name2 = ?) OR (name1 = ? AND name2 = ?);`,
    args: [data.myName, data.yourName, data.yourName, data.myName]})).rows[0];
    let token;
    if (chat)
        token = chat.token;
    else
    {
        res.status(404).json({ isNotFound: true });
        return;
    }
    
    const messages = (await db.execute(`SELECT text, name FROM messages
        WHERE token = '${token}';`)).rows;
    res.status(200).json(messages);
});

app.post("/api/getHerMessages/:count", async (req, res) =>
{
    const data = req.body;
    if (!checkPassword(data))
        return;

    const chat = (await db.execute({sql: `SELECT token FROM chats 
        WHERE (name1 = ? AND name2 = ?) OR (name1 = ? AND name2 = ?);`,
    args: [data.myName, data.yourName, data.yourName, data.myName]})).rows[0];
    const token = chat.token;
    
    const messages = (await db.execute({sql: `SELECT text, name FROM messages
        WHERE token = '${token}' AND name = ? AND number > ?;`,
    args: [data.yourName, req.params.count]})).rows;
    res.status(200).json(messages);
});

module.exports = app;
