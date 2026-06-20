# Question Pack Template

Use this file as your starting point:

```text
data/question-packs/template.json
```

To make a new pack:

1. Copy `template.json`.
2. Rename the copy, for example `football.json`.
3. Change the `id`, `title`, and `description`.
4. Add or edit questions.
5. Restart the app or refresh the host page.

## Question Format

```json
{
  "question": "Write your question here?",
  "options": [
    "First answer option",
    "Second answer option",
    "Third answer option",
    "Fourth answer option"
  ],
  "correctIndex": 1,
  "category": "My Category",
  "difficulty": "Easy",
  "timeLimit": 20,
  "image": ""
}
```

## Fields

- `question`: The question text shown to host and players.
- `options`: 2 to 4 answers.
- `correctIndex`: Which option is correct. Counting starts at `0`.
- `category`: Any category name, for example `Space`, `Football`, `Movies`.
- `difficulty`: Any label, for example `Easy`, `Medium`, `Hard`.
- `timeLimit`: Seconds players have to answer.
- `image`: Optional image path. Leave as `""` if unused.

## Correct Index Example

```json
"options": ["Earth", "Mars", "Venus", "Jupiter"],
"correctIndex": 1
```

This means `Mars` is correct because:

- `0` = Earth
- `1` = Mars
- `2` = Venus
- `3` = Jupiter

## Image Example

Put images here:

```text
public/assets/questions/
```

Then reference them like this:

```json
"image": "/assets/questions/mars.png"
```

## Categories

You do not need to create categories separately. Just type the category name in each question:

```json
"category": "Football"
```

The game stores the category with the question.
