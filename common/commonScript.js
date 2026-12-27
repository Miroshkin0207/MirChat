// Функция для задержки
export function delay(time)
{
    return new Promise(resolve => setTimeout(() => resolve(), time));
}

const listIntervals = [];
function updateScreen(currentTime)
{   
    for (let i = 0; i < listIntervals.length; i++)
    {
        if (currentTime - listIntervals[i].lastTime >= listIntervals[i].time) 
        {
            listIntervals[i].lastTime = currentTime;
            listIntervals[i].func();            
        }
    }
    requestAnimationFrame(updateScreen);
}
requestAnimationFrame(updateScreen);

export function createInterval(name, time, myFunc)
{
    listIntervals.push({name: name,
        time: time,
        timeStart: Date.now(),
        lastTime: 0,
        func: myFunc
    });
}

export function deleteInterval(name)
{
    for (let i = 0; i < listIntervals.length; i++)
    {
         if (listIntervals[i].name == name)
         {
             listIntervals[i] = null;
             listIntervals.splice(i, 1);
             return;
         }
    }
}

// Функция для угасания элемента
export function turnOff(myElement, time = 5)
{
    const element = document.querySelector(myElement);
    if (!element.style.opacity)
        element.style.opacity = 1;
    
    createInterval(myElement, time / 20, () =>
    {
       if (element.style.opacity > 0)
           element.style.opacity = Number(element.style.opacity) - 0.05;
       else
       {
           element.style.display = "none";
           deleteInterval(myElement);
       }
    });
}

// Функция для загорания элемента
export async function turnOn(myElement, isAsync = true, time = 1000, display = "flex")
{
    const element = document.querySelector(myElement);
    if (!element.style.opacity)
        element.style.opacity = 0;
    element.style.display = display;

    if (isAsync && listIntervals.length > 0)
    {
        let mini = Date.time - listIntervals[0].startTime;
        let time = 0;
        listIntervals.forEach(interval =>
        {
            if (Date.time - interval.startTime < mini)
            {
                mini = Date.time - interval.startTime;
                time = interval.time * 20 - mini;
            }
        });
        await delay(time);
    }

    createInterval(myElement, time / 20, () =>
    {
       if (element.style.opacity < 1)
           element.style.opacity = Number(element.style.opacity) + 0.05;
       else
           deleteInterval(myElement);
    });
}

// Точки при ожидании результата запроса к базе данных
const pointsText = document.querySelector("#points");
let pointsInterval;
export function points(button, isEnd = false)
{
    if (!isEnd)
    {
        button.disabled = true;
        button.style.opacity = 0.5;
        pointsInterval = setInterval(() => 
        {
            if (pointsText.innerHTML.length == 3)
                pointsText.innerHTML = "";
            else
                pointsText.innerHTML += ".";  
        }, 250); 
    }
    else
    {
        button.disabled = false;
        button.style.opacity = 1;
        clearInterval(pointsInterval);
        pointsText.innerHTML = "";
    }
}

// Вызов предупреждающего сообщения
export async function showCaution(text)
{
    const caution = document.querySelector(".caution");
    caution.style.display = "inline-block";
    caution.style.opacity = 1;
    caution.style.top = "-10%";
    document.querySelector("#cautionText").innerHTML = text;
    createInterval("caution", 5, async () =>
    {
        if (caution.style.top != "5%")
            caution.style.top = Number(caution.style.top.slice(0, -1)) + 1 + "%";
        else
        {
            await delay(1500);
            turnOff(".caution");
            deleteInterval("caution");
        }
    })  
}