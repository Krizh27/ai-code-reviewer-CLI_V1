import { GoogleGenAI } from "@google/genai";
import { log } from "console";
import dotenv from "dotenv"
import { read } from "fs";
import readline from "readline";

dotenv.config();

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
})

//take user input from CLI

function getUserInput() {
    const r1 = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    })

    return new Promise((resolve) => {
        r1.question("enter javascript code:\n", (code) => {
            r1.close();
            resolve(code);
        })
    })
}


async function reviewCode(code) {
    try {
        const prompt = `Review this JavaScript code.


Return ONLY raw JSON.

Review this code for:

1. Syntax errors
2. Style issues
3. Readability problems

Return at least one issue if any style issue exists.


The first character must be {
The last character must be }

Do not use markdown.
Do not use \`\`\`json.
Do not add explanations.

Format:

{
  "problems": [],
  "fixedCode": ""
}

Code:
${code}
`;
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        })

        return response.text;

        // console.log(response.text);

    } catch (err) {
        if (err.status === 429) {

            const match = err.message.match(
                /retry in ([\d.]+)s/i
            );

            if (match) {

                const seconds = Math.ceil(
                    Number(match[1])
                );

                console.log(
                    `Quota exceeded. Try again in ${seconds} seconds.`
                );

            } else {

                console.log(
                    "Quota exceeded. Try again later."
                );

            }

        } else if (err.status === 503) {

            console.log(
                "Model busy. Try again later."
            );
        }
        else {
            console.error("review failed, something went wrong", err);
        }
    }
    return null;
}

// const code = `function add(a,b){
//  return a+b;
//  }`;

const code = await getUserInput();

console.log("\nReviewing...\n");



// console.log(review);
// console.log(typeof review);

//cleaning and checking LLM response 

const review = await reviewCode(code);

if (!review) {
    console.log("No review received.");
    process.exit(1);
}
// const cleanedReview = review
// .replace(/```json/g, "")
// .replace(/```/g, "")
// .trim();
let parsedReview;
try {
    parsedReview = JSON.parse(review);
    console.log("Parsed review", parsedReview);
    console.log(
    JSON.stringify(parsedReview, null, 2)
);
} catch (err) {
    console.log("Invalid JSON returned by AI");
    process.exit(1);
}

// console.log(typeof parsedReview);
// console.log("===============================================")
// console.log("Problems:", parsedReview.problems);
// console.log("Fixed code:", parsedReview.fixedCode);

console.log("\nProblems:");

if (
    !parsedReview.problems ||
    !parsedReview.fixedCode
) {
    console.log("Unexpected AI response format");
    process.exit(1);
}

parsedReview.problems.forEach((problem, index) => {

    if (typeof problem === "string") {
        console.log(`${index + 1}. ${problem}`);
    } else {
        console.log(
          `${index + 1}. ${problem.message}`
        );
    }

});


console.log("\nFixed Code:\n");
console.log(parsedReview.fixedCode);


