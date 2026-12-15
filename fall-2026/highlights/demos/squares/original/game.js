/* Ultimate Tic-Tac-Toe — plain JS, no dependencies (see README.md). */
(function () {
  "use strict";

  var NBOARDS = 9;
  var LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  var boardEl = document.getElementById("board");
  var statusEl = document.getElementById("status");
  var btnHotseat = document.getElementById("mode-hotseat");
  var btnAi = document.getElementById("mode-ai");
  var btnRestart = document.getElementById("restart");

  var state = null;
  var cellButtons = [];   // cellButtons[b][r][c] = <button>

  function reset(mode) {
    state = {
      mode: mode,
      cells: [],          // cells[b][r][c] = "X" | "O" | null
      boardWin: [],       // boardWin[b] = "X" | "O" | null
      boardFull: [],      // boardFull[b] = bool
      turn: "X",
      forced: -1,         // board the current player must play in; -1 = anywhere
      over: false,
      winner: null,
      started: !!mode
    };
    for (var b = 0; b < NBOARDS; b++) {
      state.cells[b] = [[null,null,null],[null,null,null],[null,null,null]];
      state.boardWin[b] = null;
      state.boardFull[b] = false;
    }
  }

  function buildDom() {
    boardEl.innerHTML = "";
    cellButtons = [];
    for (var b = 0; b < NBOARDS; b++) {
      var sb = document.createElement("div");
      sb.className = "sboard";
      sb.setAttribute("data-b", b);
      cellButtons[b] = [];
      for (var r = 0; r < 3; r++) {
        cellButtons[b][r] = [];
        for (var c = 0; c < 3; c++) {
          var btn = document.createElement("button");
          btn.className = "cell";
          btn.type = "button";
          (function (bb, rr, cc) {
            btn.addEventListener("click", function () { onCellClick(bb, rr, cc); });
          })(b, r, c);
          cellButtons[b][r][c] = btn;
          sb.appendChild(btn);
        }
      }
      boardEl.appendChild(sb);
    }
  }

  function lineWin(arr) {
    for (var i = 0; i < LINES.length; i++) {
      var a = LINES[i][0], b = LINES[i][1], c = LINES[i][2];
      if (arr[a] && arr[a] === arr[b] && arr[b] === arr[c]) return arr[a];
    }
    return null;
  }

  function updateBoardState(b) {
    var flat = [];
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) flat.push(state.cells[b][r][c]);
    var w = lineWin(flat);
    if (w) { state.boardWin[b] = w; state.boardFull[b] = true; return; }
    state.boardFull[b] = flat.every(function (x) { return x; });
  }

  function bigWinner() {
    return lineWin(state.boardWin);
  }

  function allDone() {
    return state.boardFull.every(function (f) { return f; });
  }

  function isPlayableBoard(b) {
    return !state.boardWin[b] && !state.boardFull[b];
  }

  function legalMoves() {
    var out = [];
    for (var b = 0; b < NBOARDS; b++) {
      if (state.forced !== -1 && b !== state.forced) continue;
      if (!isPlayableBoard(b)) continue;
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
        if (!state.cells[b][r][c]) out.push({ b: b, r: r, c: c });
      }
    }
    return out;
  }

  // Would placing "player" at (b,r,c) immediately win that small board?
  function wouldWinSmall(player, b, r, c) {
    var flat = [];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      flat.push((i === r && j === c) ? player : state.cells[b][i][j]);
    }
    return !!lineWin(flat);
  }

  function place(b, r, c) {
    if (!state.started || state.over) return;
    if (state.cells[b][r][c]) return;
    if (state.forced !== -1 && b !== state.forced) return;
    if (!isPlayableBoard(b)) return;

    state.cells[b][r][c] = state.turn;
    updateBoardState(b);

    var bw = bigWinner();
    if (bw) { state.over = true; state.winner = bw; render(); return; }
    if (allDone()) { state.over = true; render(); return; }

    state.turn = (state.turn === "X") ? "O" : "X";
    var next = r * 3 + c;
    state.forced = isPlayableBoard(next) ? next : -1;
    render();

    if (state.mode === "ai" && state.turn === "O" && !state.over) {
      setTimeout(computerMove, 400);
    }
  }

  function computerMove() {
    if (!state || state.over || state.mode !== "ai" || state.turn !== "O") return;
    var moves = legalMoves();
    if (!moves.length) return;
    var best = [], bestPri = -1;
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i], pri = 0;
      if (wouldWinSmall("O", m.b, m.r, m.c)) pri = 2;        // win a small board
      else if (wouldWinSmall("X", m.b, m.r, m.c)) pri = 1;   // block X from winning one
      if (pri > bestPri) { bestPri = pri; best = [m]; }
      else if (pri === bestPri) best.push(m);
    }
    var pick = best[Math.floor(Math.random() * best.length)];
    place(pick.b, pick.r, pick.c);
  }

  function onCellClick(b, r, c) {
    if (state.mode === "ai" && state.turn === "O") return;   // computer is thinking
    place(b, r, c);
  }

  function render() {
    // mode buttons
    btnHotseat.classList.toggle("active", state.mode === "hotseat");
    btnAi.classList.toggle("active", state.mode === "ai");

    // status line
    if (!state.started) {
      statusEl.textContent = "Choose a mode to start.";
    } else if (state.over) {
      statusEl.textContent = state.winner
        ? (state.winner === "X" ? "X (red) wins the game!" : "O (black) wins the game!")
        : "Draw.";
    } else {
      var name = state.turn === "X" ? "X (red)" : "O (black)";
      statusEl.textContent = state.forced === -1
        ? name + "'s turn — play anywhere"
        : name + "'s turn — play in the highlighted board";
    }

    // boards and cells
    for (var b = 0; b < NBOARDS; b++) {
      var sb = boardEl.children[b];
      sb.classList.remove("dim", "active", "won-x", "won-o");
      if (state.boardWin[b]) sb.classList.add(state.boardWin[b] === "X" ? "won-x" : "won-o");
      if (state.started && !state.over) {
        if (state.forced === -1) {
          if (isPlayableBoard(b)) sb.classList.add("active");
          else sb.classList.add("dim");
        } else if (b === state.forced) {
          sb.classList.add("active");
        } else {
          sb.classList.add("dim");
        }
      } else if (state.over) {
        sb.classList.add("dim");
      }
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
        var btn = cellButtons[b][r][c];
        var mark = state.cells[b][r][c];
        btn.textContent = mark || "";
        btn.classList.remove("x", "o");
        if (mark === "X") btn.classList.add("x");
        if (mark === "O") btn.classList.add("o");
        btn.disabled = !!mark;
      }
    }
  }

  function startGame(mode) {
    reset(mode);
    render();
  }

  btnHotseat.addEventListener("click", function () { startGame("hotseat"); });
  btnAi.addEventListener("click", function () { startGame("ai"); });
  btnRestart.addEventListener("click", function () {
    if (state && state.mode) startGame(state.mode);
  });

  buildDom();
  reset(null);
  render();
})();
