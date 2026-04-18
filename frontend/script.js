const input = document.querySelector('#input');
const chatContainer = document.querySelector('#chat-container');
const askBtn = document.querySelector('#ask');

const threadId = Date.now().toString(36) + Math.random().toString(36).substring(2, 8);


console.log(input);

input?.addEventListener('keyup', handleEnter);
askBtn?.addEventListener('click', handleAsk);


const loading = document.createElement('div');
loading.className = 'my-6 animate-pulse';
loading.textContent = 'Thinking...';



async function generate(text){
    // append message to ui
    // send it to LLM
    // append response to ui

     const msg = document.createElement('div');
     msg.className = `my-6 bg-neutral-800 p-3 rounded-xl ml-auto max-w-fit`;
     msg.textContent = text;
     chatContainer?.appendChild(msg);
     input.value = '';

     chatContainer?.appendChild(loading);

     // call server
    const assistantMessage = await callServer(text);
    // console.log('Assistant Message:', assistantMessage);

    const assistantMsgElem = document.createElement('div');
     assistantMsgElem.className = `max-w-fit`;
     assistantMsgElem.textContent = assistantMessage;

        loading.remove();

     chatContainer?.appendChild(assistantMsgElem);

     
}
        //  server function to get response from llm
async function callServer(inputText){
    const response = await fetch('http://localhost:3001/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ threadId: threadId, message: inputText })
    });

    if(!response.ok){
        throw new Error('Network response was not ok');
    }

    const result = await response.json();
    return result.message;
}

async function handleAsk(e){
        const text = input?.value.trim();
        if(!text){
            return;
        }
        generate(text);
}



async function handleEnter(e){
    if(e.key === 'Enter' ){
        e.preventDefault();
        const text = input?.value.trim();
        if(!text){
            return;
        }
        await generate(text);
    }
}