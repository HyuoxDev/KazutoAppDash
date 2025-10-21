const list = ["😀","🥳", "😪", "🥴", "😈", "😅", "🥵", "🤣", "🧐"]

document.addEventListener("DOMContentLoaded", () => {
  let div = document.getElementById("Picker")
  let input = document.getElementById("Input")

  function insertEmoji(emoji) {
    input.value += emoji
  }

  for (let i of list) {
    let elem = document.createElement("button");
      elem.textContent = i
      elem.onclick = function () {
        insertEmoji(i)
      };
    div.appendChild(elem)
  }
});