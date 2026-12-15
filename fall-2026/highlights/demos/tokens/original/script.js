const input = document.querySelector('#sentence-input');
const charCount = document.querySelector('#char-count');
const inputMessage = document.querySelector('#input-message');
const prepareButton = document.querySelector('#prepare-button');
const predictionCard = document.querySelector('#prediction-card');
const lockedSentence = document.querySelector('#locked-sentence');
const guessInput = document.querySelector('#guess-input');
const waitButton = document.querySelector('#wait-button');
const revealButton = document.querySelector('#reveal-button');
const choiceFeedback = document.querySelector('#choice-feedback');
const answerCard = document.querySelector('#answer-card');
const tokenOutput = document.querySelector('#token-output');
const tokenTotal = document.querySelector('#token-total');
const guessReview = document.querySelector('#guess-review');
const ambiguityNote = document.querySelector('#ambiguity-note');
const resetButton = document.querySelector('#reset-button');

const dictionary = [
  '今天', '今晚', '下雨', '电影', '月色', '骑车', '差点', '摔倒', '好在',
  '一把', '把住', '很美', '规则', '模型', '词元', '人工智能', '注意力',
  '学习', '预测', '生成', '系统', '结果', '陌生', '环境', '问题', '解决'
].sort((a, b) => b.length - a.length);

let pendingSentence = '';
let pendingTokens = [];

function lengthOf(text) {
  return Array.from(text).length;
}

function updateCounter() {
  const count = lengthOf(input.value);
  charCount.textContent = count;
  inputMessage.textContent = count === 0 ? '等待输入' : count <= 100 ? '可以开始分析' : '超过 100 个字符';
  inputMessage.style.color = count > 100 ? '#bc3d26' : '';
}

function isPunctuation(char) {
  return /[，。！？；：、“”‘’（）《》,.!?;:()\[\]{}]/u.test(char);
}

function isAsciiWordStart(char) {
  return /[A-Za-z0-9]/.test(char);
}

function simulateTokenize(text) {
  const chars = Array.from(text.trim());
  const tokens = [];
  let index = 0;

  while (index < chars.length) {
    const current = chars[index];

    if (/\s/u.test(current)) {
      index += 1;
      continue;
    }

    if (isPunctuation(current)) {
      tokens.push(current);
      index += 1;
      continue;
    }

    if (isAsciiWordStart(current)) {
      let word = current;
      index += 1;
      while (index < chars.length && /[A-Za-z0-9_'’-]/.test(chars[index])) {
        word += chars[index];
        index += 1;
      }
      tokens.push(word);
      continue;
    }

    const remaining = chars.slice(index).join('');
    const match = dictionary.find((word) => remaining.startsWith(word));
    if (match) {
      tokens.push(match);
      index += Array.from(match).length;
    } else {
      tokens.push(current);
      index += 1;
    }
  }

  return tokens;
}

function prepareChallenge() {
  const sentence = input.value.trim();
  const count = lengthOf(sentence);

  if (!sentence) {
    inputMessage.textContent = '请先输入一个短句。';
    input.focus();
    return;
  }

  if (count > 100) {
    inputMessage.textContent = '短句不能超过 100 个字符。';
    input.focus();
    return;
  }

  pendingSentence = sentence;
  pendingTokens = simulateTokenize(sentence);
  lockedSentence.textContent = sentence;
  predictionCard.classList.remove('is-locked');
  guessInput.disabled = false;
  waitButton.disabled = false;
  revealButton.disabled = false;
  answerCard.hidden = true;
  choiceFeedback.textContent = '系统结果已准备好，但仍处于隐藏状态。';
  guessInput.focus();
  predictionCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function revealAnswer() {
  if (!pendingSentence) return;

  tokenOutput.replaceChildren();
  pendingTokens.forEach((token, index) => {
    const span = document.createElement('span');
    span.className = 'token';
    span.textContent = token;
    span.style.animationDelay = `${index * 45}ms`;
    tokenOutput.appendChild(span);
  });

  tokenTotal.textContent = pendingTokens.length;
  guessReview.textContent = guessInput.value.trim() || '未填写预测';

  const hasRepeatedBa = pendingSentence.includes('把把');
  ambiguityNote.hidden = !hasRepeatedBa;
  if (hasRepeatedBa) {
    ambiguityNote.textContent = '歧义提醒：“把”的连续重复可能产生多种合理边界。当前结果只来自本页的预设词典和最长匹配规则，真实 tokenizer 可能给出不同答案。';
  }

  answerCard.hidden = false;
  choiceFeedback.textContent = '你选择了公布答案。可以比较自己的预测与模拟结果。';
  answerCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetChallenge() {
  input.value = '';
  pendingSentence = '';
  pendingTokens = [];
  guessInput.value = '';
  guessInput.disabled = true;
  waitButton.disabled = true;
  revealButton.disabled = true;
  predictionCard.classList.add('is-locked');
  lockedSentence.textContent = '请先提交一个短句。';
  choiceFeedback.textContent = '';
  answerCard.hidden = true;
  updateCounter();
  input.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

input.addEventListener('input', updateCounter);
prepareButton.addEventListener('click', prepareChallenge);
revealButton.addEventListener('click', revealAnswer);
waitButton.addEventListener('click', () => {
  choiceFeedback.textContent = '答案继续隐藏。完成自己的预测后，再点击“公布系统答案”。';
  guessInput.focus();
});
resetButton.addEventListener('click', resetChallenge);

document.querySelectorAll('.example-chip').forEach((button) => {
  button.addEventListener('click', () => {
    input.value = button.dataset.example;
    updateCounter();
    input.focus();
  });
});

updateCounter();
