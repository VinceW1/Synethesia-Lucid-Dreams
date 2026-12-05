/* ══════════════════════════════════════════════════════════════════════════
   ARMOURY — the knight's kit. Three slots, every piece earned from a rank,
   every piece changing a number the battle actually reads.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var UI = window.SYN.UI;
  var Gear = window.SYN.Gear;
  var audio = window.SYN.audio;

  function rankChip(rank) {
    return '<span class="rank ' + Gear.rankClass(rank) + '">' + rank + '</span>';
  }

  function render() {
    var slots = document.getElementById('kit-slots');
    if (slots) {
      var load = Gear.loadout();
      var html = '';
      for (var i = 0; i < Gear.SLOTS.length; i++) {
        var slot = Gear.SLOTS[i];
        var it = load[slot];
        html += '<div class="kit-slot">' +
          '<span class="kit-slot-label">' + Gear.SLOT_NAMES[slot] + '</span>' +
          '<div class="kit-slot-item">' + rankChip(it.rank) +
            '<div><b>' + it.name + '</b><em>' + Gear.effectText(it) + '</em></div>' +
          '</div></div>';
      }
      slots.innerHTML = html;
    }

    var stats = document.getElementById('kit-stats');
    if (stats) {
      var s = Gear.stats();
      stats.innerHTML =
        '<div class="kit-stat"><span>Slash</span><b>×' + s.dmg.toFixed(2) + '</b></div>' +
        '<div class="kit-stat"><span>Ward / block</span><b>+' + s.guard + '</b></div>' +
        '<div class="kit-stat"><span>Unguarded loss</span><b>' + (s.cut ? '−' + s.cut : '—') + '</b></div>' +
        '<div class="kit-stat"><span>Spoils</span><b>' + (s.energy ? '+' + s.energy + ' energy' : '—') + '</b></div>';
    }

    var list = document.getElementById('kit-list');
    if (list) {
      var html2 = '';
      for (var g = 0; g < Gear.SLOTS.length; g++) {
        var slotId = Gear.SLOTS[g];
        var items = Gear.itemsFor(slotId);
        html2 += '<section class="kit-group"><h3>' + Gear.SLOT_NAMES[slotId] +
          ' <em>' + items.length + ' owned</em></h3><div class="kit-grid">';
        for (var k = 0; k < items.length; k++) {
          var item = items[k];
          var equipped = load && load[slotId] && load[slotId].id === item.id;
          html2 += '<article class="kit-item' + (equipped ? ' is-equipped' : '') + '">' +
            '<header>' + rankChip(item.rank) + '<b>' + item.name + '</b></header>' +
            '<p>' + item.desc + '</p>' +
            '<div class="kit-effect">' + Gear.effectText(item) + '</div>' +
            '<button type="button" class="soft-btn small" data-equip="' + item.id + '"' +
              (equipped ? ' disabled' : '') + '>' + (equipped ? 'Equipped' : 'Equip') + '</button>' +
            '</article>';
        }
        html2 += '</div></section>';
      }
      list.innerHTML = html2;
    }

    var foot = document.getElementById('kit-foot');
    if (foot) {
      var owned = Gear.ownedItems().length;
      var total = Object.keys(Gear.ITEMS).length;
      foot.textContent = owned + ' of ' + total +
        ' relics recovered. Each rank clear opens the next piece of its spoils.';
    }
  }

  function open() {
    audio.unlock();
    render();
    UI.openOverlay('armoury');
    audio.sfx('uiOn', { gain: .55 });
  }

  function close() {
    UI.closeOverlay('armoury');
    audio.sfx('ui', { gain: .7 });
  }

  function equip(id) {
    var item = Gear.equip(id);
    if (!item) return;
    audio.sfx('equip');
    render();
    UI.toast(item.name + ' equipped · ' + Gear.effectText(item), 3200);
  }

  function bind() {
    U.on(document.getElementById('btn-armoury'), 'click', function (e) {
      e.preventDefault();
      open();
    });
    U.on(document.getElementById('btn-armoury-close'), 'click', close);
    U.on(document.getElementById('btn-armoury-done'), 'click', close);
    var list = document.getElementById('kit-list');
    if (list) {
      list.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-equip]');
        if (!btn) return;
        equip(btn.getAttribute('data-equip'));
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  window.SYN.Armoury = { open: open, close: close, render: render };
})();
