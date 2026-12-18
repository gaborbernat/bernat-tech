function initProjectTables() {
  // the page is a static build refreshed out of band, so ages would freeze at build time in an open tab;
  // each badge reschedules itself for the moment its own label would next change
  var formatAge = function (timestamp, now) {
    var seconds = Math.max(0, now - timestamp);
    var unitSeconds;
    var unitEnd;
    var unit;
    if (seconds < 60) {
      return { label: "just now", color: "green", refreshIn: 60 - seconds };
    }
    if (seconds < 3600) {
      unitSeconds = 60;
      unitEnd = 3600;
      unit = "minute";
    } else if (seconds < 86400) {
      unitSeconds = 3600;
      unitEnd = 86400;
      unit = "hour";
    } else if (seconds < 2592000) {
      unitSeconds = 86400;
      unitEnd = 2592000;
      unit = "day";
    } else if (seconds < 31536000) {
      unitSeconds = 2592000;
      unitEnd = 31536000;
      unit = "month";
    } else {
      unitSeconds = 31536000;
      unitEnd = Infinity;
      unit = "year";
    }
    var hundredths = Math.floor((seconds * 100) / unitSeconds);
    var value = hundredths / 100;
    var refreshIn = Math.min(((hundredths + 1) * unitSeconds) / 100 - seconds, unitEnd - seconds);
    var color;
    // thresholds mirror layouts/_partials/time-ago.html so the first paint and the refresh agree
    if (seconds < 2592000) {
      color = "green";
      refreshIn = Math.min(refreshIn, 2592000 - seconds);
    } else if (seconds < 15638400) {
      color = "yellow";
      refreshIn = Math.min(refreshIn, 15638400 - seconds);
    } else {
      color = "red";
    }
    return {
      label: value + " " + unit + (value === 1 ? "" : "s") + " ago",
      color: color,
      refreshIn: refreshIn,
    };
  };

  var updateRelativeTime = function (badge) {
    if (!badge.isConnected) return;
    var age = formatAge(Number(badge.dataset.timestamp), Date.now() / 1000);
    badge.querySelector(".relative-time-label").textContent = age.label;
    badge.classList.remove("badge-gray", "badge-green", "badge-yellow", "badge-red");
    badge.classList.add("badge-" + age.color);
    setTimeout(function () {
      updateRelativeTime(badge);
    }, Math.max(1, Math.ceil(age.refreshIn * 1000)));
  };
  document.querySelectorAll(".relative-time[data-timestamp]").forEach(updateRelativeTime);

  // each view other than the overview swaps the data columns for its badge columns (ci-view, openssf-view); the
  // choice lives in the URL (?view=ci) so it survives reload and is shareable, and the older ?ci=1 links still work
  // a native <select> cannot show icons in its options, so the picker is a button plus a listbox
  var views = ["ci", "openssf"];
  var picker = document.getElementById("view-select");
  if (picker) {
    var pickerButton = picker.querySelector(".view-select-button");
    var pickerCurrent = picker.querySelector("#view-select-current");
    var menu = picker.querySelector(".view-select-menu");
    var options = Array.from(menu.querySelectorAll("[role=option]"));
    var setView = function (view) {
      document.querySelectorAll(".project-table").forEach(function (t) {
        views.forEach(function (v) {
          t.classList.toggle(v + "-view", v === view);
        });
      });
      options.forEach(function (option) {
        var chosen = option.dataset.view === view;
        option.setAttribute("aria-selected", chosen ? "true" : "false");
        if (chosen) pickerCurrent.innerHTML = option.innerHTML;
      });
    };
    var chooseView = function (view) {
      setView(view);
      var next = new URLSearchParams(location.search);
      next.delete("ci");
      if (view) {
        next.set("view", view);
      } else {
        next.delete("view");
      }
      var qs = next.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    };
    var setActive = function (option) {
      options.forEach(function (o) {
        o.classList.toggle("active", o === option);
      });
      option.id = option.id || "view-option-" + (option.dataset.view || "overview");
      menu.setAttribute("aria-activedescendant", option.id);
    };
    var openMenu = function () {
      menu.hidden = false;
      pickerButton.setAttribute("aria-expanded", "true");
      setActive(menu.querySelector("[aria-selected=true]"));
      menu.focus();
    };
    var closeMenu = function (refocus) {
      menu.hidden = true;
      pickerButton.setAttribute("aria-expanded", "false");
      if (refocus) pickerButton.focus();
    };
    var params = new URLSearchParams(location.search);
    var requested = params.get("view") || (params.get("ci") === "1" ? "ci" : "");
    setView(views.indexOf(requested) === -1 ? "" : requested);
    pickerButton.addEventListener("click", function () {
      if (menu.hidden) {
        openMenu();
      } else {
        closeMenu(true);
      }
    });
    pickerButton.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        openMenu();
      }
    });
    options.forEach(function (option) {
      option.addEventListener("click", function () {
        chooseView(option.dataset.view);
        closeMenu(true);
      });
      option.addEventListener("mousemove", function () {
        setActive(option);
      });
    });
    menu.addEventListener("keydown", function (event) {
      var index = options.indexOf(menu.querySelector(".active"));
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        var step = event.key === "ArrowDown" ? 1 : -1;
        setActive(options[(index + step + options.length) % options.length]);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        setActive(options[event.key === "Home" ? 0 : options.length - 1]);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        chooseView(options[index].dataset.view);
        closeMenu(true);
      } else if (event.key === "Escape" || event.key === "Tab") {
        closeMenu(event.key === "Escape");
      }
    });
    document.addEventListener("click", function (event) {
      if (!menu.hidden && !picker.contains(event.target)) closeMenu(false);
    });
  }

  // the Downloads header carries a toggle that trades the other data columns for one per ecosystem; like the
  // view, the choice lives in the URL (?breakdown=1)
  document.querySelectorAll(".dl-breakdown-toggle").forEach(function (button) {
    var table = button.closest("table");
    var setBreakdown = function (on) {
      table.classList.toggle("dl-breakdown", on);
      button.setAttribute("aria-expanded", on ? "true" : "false");
      button.title = (on ? "Hide" : "Show") + " downloads per ecosystem";
    };
    setBreakdown(new URLSearchParams(location.search).get("breakdown") === "1");
    button.addEventListener("click", function (event) {
      event.stopPropagation(); // the header around the button sorts on click
      var on = !table.classList.contains("dl-breakdown");
      setBreakdown(on);
      var next = new URLSearchParams(location.search);
      if (on) {
        next.set("breakdown", "1");
      } else {
        next.delete("breakdown");
      }
      var qs = next.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    });
    button.addEventListener("keydown", function (event) {
      event.stopPropagation(); // or Enter would reach the header's own key handler and sort instead
    });
  });

  document.querySelectorAll(".project-table th[data-sort]").forEach(function (th) {
    th.tabIndex = 0;
    th.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        th.click();
      }
    });
    th.addEventListener("click", function () {
      var table = this.closest("table");
      var tbody = table.querySelector("tbody");
      var rows = Array.from(tbody.querySelectorAll("tr"));
      var colIndex = Array.from(this.parentNode.children).indexOf(this);
      // first click sorts descending, so the biggest projects lead
      var asc = this.dataset.dir === "desc";
      this.dataset.dir = asc ? "asc" : "desc";

      table.querySelectorAll("th[data-sort]").forEach(function (h) {
        h.classList.remove("sort-asc", "sort-desc");
        h.setAttribute("aria-sort", "none");
      });
      this.classList.add(asc ? "sort-asc" : "sort-desc");
      this.setAttribute("aria-sort", asc ? "ascending" : "descending");

      var sortType = this.dataset.sort;
      rows.sort(function (a, b) {
        if (sortType === "name") {
          var linkA = a.children[colIndex]?.querySelector("a");
          var linkB = b.children[colIndex]?.querySelector("a");
          var va = (linkA?.textContent || "").trim().toLowerCase();
          var vb = (linkB?.textContent || "").trim().toLowerCase();
          return asc ? va.localeCompare(vb) : vb.localeCompare(va);
        }
        var rawA = a.children[colIndex]?.dataset.value;
        var rawB = b.children[colIndex]?.dataset.value;
        var hasA = rawA != null && rawA !== "";
        var hasB = rawB != null && rawB !== "";
        if (!hasA && !hasB) return 0;
        if (!hasA) return 1;
        if (!hasB) return -1;
        var va = parseFloat(rawA);
        var vb = parseFloat(rawB);
        return asc ? va - vb : vb - va;
      });
      rows.forEach(function (row) {
        tbody.appendChild(row);
      });
    });
  });

  function formatCount(n) {
    return n.toLocaleString("en-US").replace(/,/g, "_");
  }

  // totals cover the rows currently on screen, so they stay honest once a filter narrows the table
  var updateTotals = function (table) {
    var row = table.querySelector("tfoot tr.summary-row");
    if (!row) return;
    var sum = function (selector, attr) {
      var total = 0;
      table.querySelectorAll("tbody tr:not([hidden]) " + selector).forEach(function (cell) {
        total += parseInt(cell.dataset[attr], 10) || 0;
      });
      return formatCount(total);
    };
    var dlCell = row.querySelector(".summary-downloads");
    if (dlCell) {
      dlCell.innerHTML = '<span class="badge badge-green">' + sum("td.dl-cell", "monthly") + "/mo</span>";
    }
    row.querySelectorAll("td[data-channel]").forEach(function (cell) {
      var total = sum("td.ch-" + cell.dataset.channel, "value");
      cell.innerHTML = '<span class="badge badge-green">' + total + "/mo</span>";
    });
    var starCell = row.querySelector(".summary-stars");
    if (starCell) {
      starCell.innerHTML = '<span class="badge badge-yellow">' + sum("td.star-cell", "value") + "</span>";
    }
  };

  document.querySelectorAll(".project-table").forEach(function (table) {
    var dlHeader = table.querySelector('th[data-sort="downloads"]');
    if (dlHeader) {
      dlHeader.click();
    } else {
      var dateHeader = table.querySelector('th[data-sort="date"]');
      if (dateHeader) {
        dateHeader.click();
      }
    }
  });

  // multi-select filters over three independent axes, each reflected in the URL
  // (?langs=rust&kinds=pre-commit&orgs=tox-dev) so they survive reload and are shareable. Within a bar the
  // selections OR together; the bars AND, so Rust + Pre-commit hook asks for Rust pre-commit hooks. Labels
  // come off the rendered rows, so the toolbars never drift from what data/projects.yaml produces.
  document.querySelectorAll(".project-table").forEach(function (table, tableIndex) {
    var rows = Array.from(table.querySelectorAll("tbody tr"));
    var params = new URLSearchParams(location.search);

    // every lang and kind slug is rendered as a .pkg-type badge, so the pill borrows that badge's icon
    // and label rather than keeping a second copy of the mapping here
    var fromBadges = function (attr) {
      return function () {
        var by = {};
        rows.forEach(function (row) {
          (row.dataset[attr] || "")
            .split(",")
            .filter(Boolean)
            .forEach(function (slug) {
              if (by[slug]) return;
              var badge = row.querySelector('.pkg-type[data-slug="' + slug + '"]');
              if (!badge) return;
              by[slug] = { slug: slug, icon: badge.querySelector("i").cloneNode(true), label: badge.dataset.label || slug };
            });
        });
        return Object.keys(by)
          .map(function (slug) {
            return by[slug];
          })
          .sort(function (a, b) {
            return a.label.localeCompare(b.label);
          });
      };
    };

    var dimensions = [
      { key: "langs", attr: "filterLangs", label: "Filter by language", entries: fromBadges("filterLangs") },
      { key: "kinds", attr: "filterKinds", label: "Filter by kind", entries: fromBadges("filterKinds") },
      {
        key: "orgs",
        attr: "filterOrgs",
        label: "Filter by org",
        // orgs have no per-org logo, so they share one building glyph; it still separates them from the
        // other pills at a glance and keeps the bars visually consistent
        entries: function () {
          var seen = [];
          rows.forEach(function (row) {
            (row.dataset.filterOrgs || "")
              .split(",")
              .filter(Boolean)
              .forEach(function (org) {
                if (seen.indexOf(org) === -1) seen.push(org);
              });
          });
          return seen.sort().map(function (org) {
            var icon = document.createElement("i");
            icon.className = "fas fa-building";
            icon.setAttribute("aria-hidden", "true");
            return { slug: org, icon: icon, label: org };
          });
        },
      },
    ];

    // a page can hold several tables sharing one query string, so each honours only the values it can
    // offer; otherwise a param meant for the projects table would blank the maintenance one with no pill
    // to undo it
    dimensions.forEach(function (dim) {
      dim.items = dim.entries();
      var offered = new Set(
        dim.items.map(function (item) {
          return item.slug;
        }),
      );
      dim.selected = new Set(
        (params.get(dim.key) || "")
          .split(",")
          .filter(function (v) {
            return offered.has(v);
          }),
      );
      dim.offered = offered;
    });

    // hide a data column entirely once every currently-visible row has nothing in it (e.g. filtering down to
    // the monorepo leaves Downloads, Version and Release empty); recomputed on every filter change. The CI and
    // OpenSSF columns are skipped — their display is driven by the view picker, which would override [hidden].
    var headerCells = Array.from(table.querySelectorAll("thead tr th"));
    var footerRow = table.querySelector("tfoot tr.summary-row");
    var updateColumnVisibility = function (visibleRows) {
      headerCells.forEach(function (th, idx) {
        if (idx < 2 || th.classList.contains("col-ci") || th.classList.contains("col-openssf")) return;
        var hasContent = visibleRows.some(function (row) {
          var cell = row.children[idx];
          return !!cell && (cell.querySelector("a, img") || cell.textContent.trim() !== "");
        });
        th.hidden = !hasContent;
        visibleRows.forEach(function (row) {
          var cell = row.children[idx];
          if (cell) cell.hidden = !hasContent;
        });
        var footCell = footerRow && footerRow.children[idx];
        if (footCell) footCell.hidden = !hasContent;
      });
    };

    var applyFilter = function () {
      rows.forEach(function (row) {
        row.hidden = dimensions.some(function (dim) {
          if (!dim.selected.size) return false;
          return !(row.dataset[dim.attr] || "").split(",").some(function (v) {
            return dim.selected.has(v);
          });
        });
      });
      updateColumnVisibility(
        rows.filter(function (row) {
          return !row.hidden;
        }),
      );
      updateTotals(table);
    };

    var syncUrl = function () {
      var next = new URLSearchParams(location.search);
      dimensions.forEach(function (dim) {
        // replace only the values this table owns, leaving another table's selection in place
        var merged = (next.get(dim.key) || "")
          .split(",")
          .filter(function (v) {
            return v && !dim.offered.has(v);
          })
          .concat(Array.from(dim.selected))
          .sort();
        if (merged.length) {
          next.set(dim.key, merged.join(","));
        } else {
          next.delete(dim.key);
        }
      });
      var qs = next.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    };

    // three stacked bars read as a lot of chrome above the table, so they live in a panel toggled by a
    // dedicated button. The toggle is a sibling of the panel, not its container, so showing the panel
    // only pushes the table down — it never resizes or moves the toggle itself. Open by default only
    // when a URL-supplied filter is already active, so a shared filtered link still shows what's applied.
    var panel = document.createElement("div");
    panel.className = "type-filters-panel";
    panel.id = "project-filters-" + tableIndex;
    var filterToggle = document.createElement("button");
    filterToggle.type = "button";
    filterToggle.className = "type-filters-toggle";
    filterToggle.setAttribute("aria-controls", panel.id);
    var setPanelOpen = function (open) {
      panel.hidden = !open;
      filterToggle.setAttribute("aria-expanded", open ? "true" : "false");
    };
    filterToggle.addEventListener("click", function () {
      setPanelOpen(panel.hidden);
    });
    var updateSummary = function () {
      var activeCount = dimensions.reduce(function (n, dim) {
        return n + dim.selected.size;
      }, 0);
      filterToggle.textContent = "Filters" + (activeCount ? " (" + activeCount + ")" : "");
    };

    var hasBar = false;
    dimensions.forEach(function (dim) {
      // a lone option filters nothing, so the smaller tables get no bar for that dimension
      if (dim.items.length < 2) return;
      hasBar = true;
      var bar = document.createElement("div");
      bar.className = "type-filter";
      bar.setAttribute("role", "group");
      bar.setAttribute("aria-label", dim.label);
      dim.items.forEach(function (item) {
        var pill = document.createElement("button");
        pill.type = "button";
        pill.className = "type-filter-pill";
        var on = dim.selected.has(item.slug);
        pill.classList.toggle("active", on);
        pill.setAttribute("aria-pressed", on ? "true" : "false");
        pill.appendChild(item.icon);
        var text = document.createElement("span");
        text.textContent = item.label;
        pill.appendChild(text);
        pill.addEventListener("click", function () {
          if (dim.selected.has(item.slug)) {
            dim.selected.delete(item.slug);
          } else {
            dim.selected.add(item.slug);
          }
          var active = dim.selected.has(item.slug);
          pill.classList.toggle("active", active);
          pill.setAttribute("aria-pressed", active ? "true" : "false");
          applyFilter();
          syncUrl();
          updateSummary();
        });
        bar.appendChild(pill);
      });
      panel.appendChild(bar);
    });
    if (hasBar) {
      setPanelOpen(
        dimensions.some(function (dim) {
          return dim.selected.size > 0;
        }),
      );
      updateSummary();
      var toolbar = document.createElement("div");
      toolbar.className = "table-toolbar";
      // the page-wide view picker switches every table at once; pair it with the first table's filter row so
      // collapsed they read as one compact line instead of stacked controls
      if (tableIndex === 0) {
        var picker = document.getElementById("view-select");
        if (picker) toolbar.appendChild(picker);
      }
      toolbar.appendChild(filterToggle);
      toolbar.appendChild(panel);
      // above the scroll wrapper, so the filters stay put while a narrow screen scrolls the table sideways
      var scroller = table.parentNode;
      scroller.parentNode.insertBefore(toolbar, scroller);
    }
    applyFilter();
  });

  // The tables are wider than the 90rem text column, so they spilled past it and the page looked off centre on
  // wide windows. Size the column to the widest table's natural width instead (the stylesheet caps it at the
  // window), and scroll a table sideways only when the window is too narrow for it: a scroll box also anchors
  // the sticky header, which should keep sticking to the page whenever the table fits. Re-measured whenever a
  // table or its box changes size (window resize, filters, badges loading). Every view is measured, not just the
  // shown one, so switching between them never changes the page width.
  var tables = Array.from(document.querySelectorAll(".project-table"));
  var column = tables.length ? tables[0].closest(".container") : null;
  var viewClasses = ["ci-view", "openssf-view"];
  var fitTables = function () {
    var widest = 0;
    tables.forEach(function (table) {
      var previousWidth = table.style.width;
      var previousClass = table.className;
      table.style.width = "max-content";
      [""].concat(viewClasses).forEach(function (view) {
        table.classList.remove.apply(table.classList, viewClasses);
        if (view) table.classList.add(view);
        widest = Math.max(widest, table.offsetWidth);
      });
      table.className = previousClass;
      table.style.width = previousWidth;
    });
    if (column) column.style.setProperty("--project-table-width", widest + "px");
    tables.forEach(function (table) {
      var scroller = table.parentNode;
      scroller.classList.toggle("is-overflowing", table.offsetWidth > scroller.clientWidth + 1);
    });
  };
  if (tables.length) {
    fitTables();
    var observer = new ResizeObserver(fitTables);
    tables.forEach(function (table) {
      observer.observe(table);
      observer.observe(table.parentNode);
    });
  }
  return function () {
    if (observer) observer.disconnect();
  };
}

document.addEventListener("DOMContentLoaded", function () {
  var cleanup = initProjectTables();
  var builtAt = document.getElementById("footer-ts").dateTime;
  var refreshing = false;
  var refresh = async function () {
    if (refreshing) return;
    refreshing = true;
    try {
      var response = await fetch(location.pathname, { cache: "no-store" });
      if (!response.ok) return;
      var page = new DOMParser().parseFromString(await response.text(), "text/html");
      var nextBuiltAt = page.getElementById("footer-ts")?.dateTime;
      var article = document.querySelector(".container.page article");
      var nextArticle = page.querySelector(".container.page article");
      var footer = document.querySelector(".footer .container");
      var nextFooter = page.querySelector(".footer .container");
      if (!nextBuiltAt || !article || !nextArticle || !footer || !nextFooter || nextBuiltAt <= builtAt) return;
      var currentCommit = footer.querySelector('a[href*="/commit/"]')?.href;
      var nextCommit = nextFooter.querySelector('a[href*="/commit/"]')?.href;
      if (currentCommit && nextCommit && currentCommit !== nextCommit) {
        location.reload();
        return;
      }

      var state = Array.from(document.querySelectorAll(".project-table")).map(function (table) {
        var headers = Array.from(table.querySelectorAll("th[data-sort]"));
        var sorted = table.querySelector("th[aria-sort='ascending'], th[aria-sort='descending']");
        var panel = table.parentNode.previousElementSibling?.querySelector(".type-filters-panel");
        return {
          sortIndex: headers.indexOf(sorted),
          direction: sorted?.dataset.dir,
          filtersOpen: panel ? !panel.hidden : false,
          scrollLeft: table.parentNode.scrollLeft,
        };
      });
      cleanup();
      article.innerHTML = nextArticle.innerHTML;
      footer.innerHTML = nextFooter.innerHTML;
      cleanup = initProjectTables();
      document.querySelectorAll(".project-table").forEach(function (table, index) {
        var saved = state[index];
        if (!saved) return;
        var sorted = table.querySelectorAll("th[data-sort]")[saved.sortIndex];
        if (sorted) {
          delete sorted.dataset.dir;
          sorted.click();
          if (saved.direction === "asc") sorted.click();
        }
        var toolbar = table.parentNode.previousElementSibling;
        var panel = toolbar?.querySelector(".type-filters-panel");
        var toggle = toolbar?.querySelector(".type-filters-toggle");
        if (panel && toggle) {
          panel.hidden = !saved.filtersOpen;
          toggle.setAttribute("aria-expanded", saved.filtersOpen ? "true" : "false");
        }
        table.parentNode.scrollLeft = saved.scrollLeft;
      });
      var footerTime = document.getElementById("footer-ts");
      var date = new Date(nextBuiltAt);
      var pad = function (number) {
        return String(number).padStart(2, "0");
      };
      footerTime.textContent =
        date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + " " +
        pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds());
      builtAt = nextBuiltAt;
    } catch (error) {
      console.warn("Could not refresh project data", error);
    } finally {
      refreshing = false;
    }
  };
  setInterval(refresh, 10 * 60 * 1000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) refresh();
  });
});
