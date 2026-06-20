# ChatGPT Template For Picture Questions

Use this when asking ChatGPT to create new picture-based trivia questions for this app.

## Copy/Paste Prompt

```text
Create a JSON trivia question pack for my local WiFi trivia app.

Topic:
[WRITE TOPIC HERE, for example: Famous Monuments, Football Logos, Movie Characters, Animals, Flags]

Audience:
[WRITE AUDIENCE HERE, for example: kids, adults, mixed family, beginners, experts]

Number of questions:
[WRITE NUMBER HERE]

Rules:
- Output valid JSON only.
- Use this exact structure:
  {
    "id": "pack-id-here",
    "title": "Pack Title Here",
    "description": "Short description here.",
    "questions": []
  }
- Each question must have:
  - "question"
  - "options"
  - "correctIndex"
  - "category"
  - "difficulty"
  - "timeLimit"
  - "image"
- Each question must have exactly 4 answer options.
- "correctIndex" must be 0, 1, 2, or 3.
- Use a timeLimit between 15 and 30 seconds.
- The "image" field must use this format:
  "/assets/questions/[pack-folder]/[image-file-name].svg"
- Use lowercase file names with hyphens, for example:
  "/assets/questions/monuments/eiffel-tower.svg"
- Do not include explanations outside the JSON.

Question style:
- The player sees a picture and chooses the correct answer.
- Use question text like:
  "Which famous monument is shown?"
  "Which animal is shown?"
  "Which flag is shown?"
  "Which football club badge is shown?"

Also create a second section after the JSON called IMAGE_LIST.
In IMAGE_LIST, list every image file that must be created, with a short image description.

Example IMAGE_LIST format:
- /assets/questions/monuments/eiffel-tower.svg — simple clear image of the Eiffel Tower
- /assets/questions/monuments/big-ben.svg — simple clear image of Big Ben clock tower
```

## Example ChatGPT Output

```json
{
  "id": "famous-monuments",
  "title": "Famous Monuments",
  "description": "Guess the famous monument from the image.",
  "questions": [
    {
      "question": "Which famous monument is shown?",
      "options": ["Eiffel Tower", "Big Ben", "Leaning Tower of Pisa", "Burj Khalifa"],
      "correctIndex": 0,
      "category": "Monuments",
      "difficulty": "Easy",
      "timeLimit": 20,
      "image": "/assets/questions/monuments/eiffel-tower.svg"
    }
  ]
}
```

## Where To Put The JSON

Save the question pack here:

```text
data/question-packs/
```

Example:

```text
data/question-packs/famous-monuments.json
```

## Where To Put Images

Save question images here:

```text
public/assets/questions/
```

Use one folder per pack:

```text
public/assets/questions/monuments/
public/assets/questions/animals/
public/assets/questions/flags/
```

If JSON says:

```json
"image": "/assets/questions/monuments/eiffel-tower.svg"
```

Then the image file must exist here:

```text
public/assets/questions/monuments/eiffel-tower.svg
```

## Correct Index Reminder

Counting starts at `0`.

```json
"options": ["Eiffel Tower", "Big Ben", "Taj Mahal", "Colosseum"],
"correctIndex": 0
```

This means `Eiffel Tower` is correct.

```json
"options": ["Eiffel Tower", "Big Ben", "Taj Mahal", "Colosseum"],
"correctIndex": 2
```

This means `Taj Mahal` is correct.

## Good Picture Question Topics

- Famous monuments
- Country flags
- Animals
- Food
- Car brands
- Football club badges
- Movie characters
- Video game characters
- Landmarks by city
- World maps or country shapes
- Famous paintings
- Instruments
- Tools
- Plants and flowers

## Image Prompt Template

Use this when asking ChatGPT, PixelLab, or another image tool to make the actual image.

```text
Create a simple clean trivia question image of:
[SUBJECT HERE]

Style:
- Clear recognizable silhouette
- Bright friendly quiz game style
- No text
- Centered subject
- Simple background
- Easy to recognize on a phone screen
- 16:9 image
- SVG or PNG

Save path:
[IMAGE PATH HERE]
```

Example:

```text
Create a simple clean trivia question image of:
The Eiffel Tower

Style:
- Clear recognizable silhouette
- Bright friendly quiz game style
- No text
- Centered subject
- Simple background
- Easy to recognize on a phone screen
- 16:9 image
- SVG or PNG

Save path:
/assets/questions/monuments/eiffel-tower.svg
```

## Quality Checklist

Before using a pack:

- JSON is valid.
- Every question has 4 options.
- `correctIndex` points to the correct answer.
- Every image path starts with `/assets/questions/`.
- Every image file exists in `public/assets/questions/`.
- Image is readable on a phone.
- Question does not reveal the answer in the image filename on screen. The filename is fine because players do not see it.

## Test In The App

1. Start the server.
2. Open the host screen.
3. Select the new pack.
4. Click **Create Room**.
5. Click **Test Questions**.
6. Check every picture, answer option, and reveal screen.
