import Groq from "groq-sdk";
import {tavily} from '@tavily/core'
import NodeCache from "node-cache";
// import readline from 'node:readline/promises';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });
const cache = new NodeCache({ stdTTL: 60 * 60 * 24 }); // 24 h ke baad entery data delete ho jayega

// {
//    userid: [message]
// }

export async function generate(userMessage, threadId) {

  // readline ka use user se input lene ke liye ki user multiple question puch sake, aur har question ke baad assistant answer de sake
  // const rl = readline.createInterface({input: process.stdin, output: process.stdout});

  const baseMessages = [
      {  
        role: "system",
        content: `You are a helpful assistant who know answer the asked questionns.
        You have access to following tools:
        1.webSearch(query: string): Use this tool to search the latest information and realtime data on the internet. Always use this tool when user ask for current information or information which is not available in your training data.
        Decide when to use your knowlwdge and when to use tool.
        Do not mention the tool unless needed.
        Example:
        Q: What is current weather in siwan?
        A: (use the search tool to find the latest weather information) 
        current date and time: ${new Date().toUTCString()}`,
      },

      // initial user message, iski jarurat nhi h, kyuki readline se user input lenge, aur uske baad messages array me push kar denge
      // {
      //   role: "user",
      //   content: "what is current weather in siwan", 
      // },
    ]
    
    const messages = cache.get(threadId) ?? baseMessages;

  // while(true){     // user input le liye taki multiple question answer kar sake
 
    //  const question = await rl.question('You:');     // readline kewal terminal me input lene ke liye use hota 
    //  if(question === 'bye'){
    //   break;
    //  }

      if (!userMessage || typeof userMessage !== 'string') {
      throw new Error("Invalid user message");
      }
      messages.push({
      role: 'user',
      content: userMessage,
      });



   const MAX_RETRIES = 10;   // to stop infinite loop after 10 retries, 
   let count =0;

   while(true){    
    
    if(count > MAX_RETRIES){
      return 'I could not find the result after multiple attempts. Please try again later.'
    }
    count++;

    const completion = await groq.chat.completions.create({
    temperature: 0,
    //top_p: 1,
    //stop: 'ga',  //negative
    //max_completion_tokens: 1000,
    //frequency_penalty: 1,
    //presence_penalty:1,
    //response_format: { type: "json_object" },
    model: "llama-3.3-70b-versatile",
    messages: messages,
    tools:[
      {
      "type": "function",
      "function": {
        "name": "webSearch",
        "description": "Search the latest  information and realtime data on the internet",
        "parameters": {
          // JSON Schema object
          "type": "object",
          "properties": {
            query: {
              "type": "string",
              "description": "The search query to perform search on"
            },
            // "unit": {
            //   "type": "string",
            //   "enum": ["celsius", "fahrenheit"]
            // }
          },
          "required": ["query"]
        }
      }
    }
    ],
    tool_choice: 'auto',  // llm khud decision le sakta h ki tool call krna h ya nhi
  });


   messages.push(completion.choices[0].message);  // tool call krne se pehle ki message

   const toolCalls = completion.choices[0].message.tool_calls
 
   if(!toolCalls){    // final ans generate ho chuka h 

     // here we end the chatbot response so again push message for previous response
     cache.set(threadId, messages);
    //  console.log(cache);

     return  completion.choices[0].message.content;
   }

   for(const tool of toolCalls){
    //  console.log('tool:', tool);
     const functionName = tool.function.name;
     const functionParams = tool.function.arguments;

     if(functionName === 'webSearch'){
       const toolResult = await webSearch(JSON.parse(functionParams));
      //  console.log('Tool result', toolResult);


        messages.push({        // tool call krne ke baad ka message, jisme tool ka result bhi hoga
          role: 'tool',
          content: JSON.stringify(toolResult),
          name: functionName,
          tool_call_id: tool.id,
     });
    }
   }

        // iski jarurat nhi h kyuki loop complete hone ke baad fir se completion generate ho jayega
  //  const completion2 = await groq.chat.completions.create({    // tool call krne ke baad se fir se completion generate karna h final answer ke liye
  //   temperature: 0,
  //   //top_p: 1,
  //   //stop: 'ga',  //negative
  //   //max_completion_tokens: 1000,
  //   //frequency_penalty: 1,
  //   //presence_penalty:1,
  //   //response_format: { type: "json_object" },
  //   model: "llama-3.3-70b-versatile",
    
  //   messages: messages,
  //   tools:[
  //     {
  //     "type": "function",
  //     "function": {
  //       "name": "webSearch",
  //       "description": "Search the latest  information and realtime data on the internet",
  //       "parameters": {
  //         // JSON Schema object
  //         "type": "object",
  //         "properties": {
  //           query: {
  //             "type": "string",
  //             "description": "The search query to perform search on"
  //           },
  //           // "unit": {
  //           //   "type": "string",
  //           //   "enum": ["celsius", "fahrenheit"]
  //           // }
  //         },
  //         "required": ["query"]
  //       }
  //     }
  //   }
  //   ],
  //   tool_choice: 'auto',  // llm khud le sakta h ki tool call krna h ya nhi
  // });
  // console.log(JSON.stringify(completion2.choices[0].message, null, 2)); 

  

   
  }

//  rl.close();

}
// generate().catch(console.error);

async function webSearch({ query}){
  console.log('calling web search...');
  const response = await tvly.search(query);
  const finalResult = response.results.map((result) => result.content);
  return finalResult;
}

