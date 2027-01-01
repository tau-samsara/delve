// ==UserScript==
// @name         Delve
// @namespace    https://spelunkr.tv/
// @author       tau-samsara
// @version      1.0.82
// @description  Adds quality-of-life features to spelunkr.tv that are commonly requested in the official discord feature-requests channel. Unofficial: not affiliated with or endorsed by Spelunkr.
// @updateURL    https://raw.githubusercontent.com/tau-samsara/delve/main/delve.user.js
// @downloadURL  https://raw.githubusercontent.com/tau-samsara/delve/main/delve.user.js
// @match        https://spelunkr.tv/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_xmlhttpRequest
// @grant        GM_info
// @connect      data.spelunkr.tv
// @connect      raw.githubusercontent.com
// @connect      archive.org
// @connect      query.wikidata.org
// @require      https://cdn.jsdelivr.net/npm/mp4box@0.5.3/dist/mp4box.all.min.js#sha384-RyFQqcBUUqiEfdv75igp1ok8+h4+91qRkmfKJKyQZkPUoJql/dyMfnO5BRJAEMQd
// ==/UserScript==

// MIT License
//
// Copyright (c) 2026 tau-samsara
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

