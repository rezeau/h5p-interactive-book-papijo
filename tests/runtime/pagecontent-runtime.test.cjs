'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const {
  EventDispatcher,
  FakeChild,
  FakeDocument,
  FakeElement,
  FakeWindow,
  createBaseH5P,
  loadProductionClass,
  minimalConfig,
  contentData,
} = require('./helpers/harness.cjs');

function createPageHarness(options = {}) {
  const document = new FakeDocument();
  const window = new FakeWindow();
  const H5P = createBaseH5P();
  const browserSelf = { kind: 'window-self-sentinel' };
  const runnableCalls = [];
  const taskChecks = [];
  const instances = options.instances || [];
  let runnableIndex = 0;
  let fragments = options.fragments || {};

  H5P.newRunnable = (chapter, contentId, wrapper, skipResize, instanceContentData) => {
    const instance = instances[runnableIndex++];
    runnableCalls.push({ chapter, contentId, wrapper, skipResize, instanceContentData, instance });
    return instance;
  };
  H5P.ColumnPapiJo = {
    isTask(instance) {
      taskChecks.push(instance);
      return instance.spec.isTask === true;
    },
  };

  class Summary extends EventDispatcher {
    constructor(config, parent, chapters) {
      super();
      this.config = config;
      this.parent = parent;
      this.chapters = chapters;
      this.addCount = 0;
      this.setCount = 0;
    }

    addSummaryPage() {
      this.addCount++;
    }

    setChapters(chapters) {
      this.chapters = chapters;
      this.setCount++;
    }
  }
  const URLTools = {
    extractFragmentsFromURL() {
      return { ...fragments };
    },
  };

  const loaded = loadProductionClass('src/scripts/pagecontent.js', 'PageContent', {
    H5P,
    URLTools,
    Summary,
    document,
    window,
    self: browserSelf,
    setTimeout(handler) {
      handler();
      return 1;
    },
  });

  class Parent extends EventDispatcher {
    constructor() {
      super();
      this.contentId = '42';
      this.activeChapter = 0;
      this.activeChapterChanges = [];
      this.bubbleRegistrations = [];
      this.validateFragments = () => true;
      this.hashWindow = window;
      this.mainWrapper = { get: () => new FakeElement('div') };
      this.sideBar = { redirectHandler() {} };
      this.progressUpdates = [];
    }

    hasValidChapters() {
      return options.hasValidChapters !== false;
    }

    hasSummary() {
      return options.hasSummary === true;
    }

    hasCover() {
      return false;
    }

    getActiveChapter() {
      return this.activeChapter;
    }

    setActiveChapter(index) {
      this.activeChapter = index;
      this.activeChapterChanges.push(index);
    }

    bubbleUp(origin, eventName, target) {
      this.bubbleRegistrations.push({ origin, eventName, target });
    }

    updateChapterProgress(chapterId, changed) {
      this.progressUpdates.push({ chapterId, changed });
    }
  }

  return {
    PageContent: loaded.Class,
    Parent,
    H5P,
    browserSelf,
    document,
    runnableCalls,
    setFragments(value) {
      fragments = value;
    },
    taskChecks,
    window,
  };
}

function chapterConfig(title, content) {
  return {
    metadata: { title },
    subContentId: title.toLowerCase().replace(/\s+/g, '-'),
    params: { content },
  };
}

test('chapter creation passes browser self as parent and chapter-specific previousState', () => {
  const section1 = new FakeChild({ subContentId: 'task-1', machineName: 'H5P.MultiChoice', isTask: true, answerGiven: true });
  const section2 = new FakeChild({ subContentId: 'text-2', machineName: 'H5P.AdvancedText', isTask: false });
  const column1 = new FakeChild({ subContentId: 'column-1', instances: [section1], renderedSections: 1 });
  const column2 = new FakeChild({ subContentId: 'column-2', instances: [section2], renderedSections: 1 });
  const harness = createPageHarness({ instances: [column1, column2] });
  const parent = new harness.Parent();
  const config = minimalConfig(0);
  config.chapters = [
    chapterConfig('One', [{ content: { library: 'H5P.MultiChoice 1.16', params: {} } }]),
    chapterConfig('Two', [{ content: { library: 'H5P.AdvancedText 1.1', params: {} } }]),
  ];
  const previousState = {
    chapters: [
      { state: { instances: ['first'] }, completed: true, tasksLeft: 0, sections: [{ taskDone: true }] },
      { state: { instances: ['second'] }, completed: false, tasksLeft: 0, sections: [{ taskDone: false }] },
    ],
  };

  const page = new harness.PageContent(config, '42', { previousState }, parent, {
    l10n: { markAsFinished: 'Done' },
    behaviour: config.behaviour,
  });

  assert.equal(harness.runnableCalls.length, 2);
  assert.equal(harness.runnableCalls[0].instanceContentData.parent, harness.browserSelf);
  assert.notEqual(harness.runnableCalls[0].instanceContentData.parent, parent);
  assert.deepEqual(harness.runnableCalls[0].instanceContentData.previousState, { instances: ['first'] });
  assert.deepEqual(harness.runnableCalls[1].instanceContentData.previousState, { instances: ['second'] });
  assert.equal(page.chapters[0].completed, true);
  assert.equal(page.chapters[0].maxTasks, 1);
  assert.equal(page.chapters[0].tasksLeft, 0);
  assert.equal(page.chapters[0].sections[0].taskDone, true);
  assert.equal(column1.attachCount, 1);
  assert.equal(column2.attachCount, 1);
});

test('saved top-section redirect can fire before InteractiveBook status-bar initialization', () => {
  const section = new FakeChild({
    subContentId: 'task-1',
    machineName: 'H5P.MultiChoice',
    isTask: true,
  });
  const column = new FakeChild({
    subContentId: 'column-1',
    instances: [section],
    renderedSections: 1,
  });
  const harness = createPageHarness({
    fragments: {
      h5pbookid: '42',
      chapter: 'h5p-interactive-book-chapter-column-1',
      section: 'top',
    },
    instances: [column],
  });
  const parent = new harness.Parent();
  parent.on('scrollToTop', () => parent.statusBarHeader.wrapper.scrollIntoView());
  const config = minimalConfig(0);
  config.chapters = [
    chapterConfig('One', [{ content: { library: 'H5P.MultiChoice 1.16', params: {} } }]),
  ];

  assert.throws(
    () => new harness.PageContent(config, '42', {}, parent, {
      l10n: { markAsFinished: 'Done' },
      behaviour: config.behaviour,
    }),
    (error) => error.name === 'TypeError' && /wrapper/.test(error.message),
  );
  assert.equal(harness.window.animationFrameCount, 1);
  assert.equal(column.attachCount, 0);
});

test('nested Row and RowColumn instances are flattened before task detection', () => {
  const nestedTask = new FakeChild({ subContentId: 'nested-task', machineName: 'H5P.TrueFalse', isTask: true });
  const rowColumn = new FakeChild({ subContentId: 'row-column', machineName: 'H5P.RowColumn', instances: [nestedTask] });
  const row = new FakeChild({ subContentId: 'row', machineName: 'H5P.Row', instances: [rowColumn] });
  const topColumn = new FakeChild({ subContentId: 'column-row', instances: [row], renderedSections: 1 });
  const harness = createPageHarness({ instances: [topColumn] });
  const parent = new harness.Parent();
  const config = minimalConfig(0);
  config.chapters = [chapterConfig('Nested', [{
    content: {
      library: 'H5P.Row 1.0',
      params: {
        columns: [{
          content: {
            library: 'H5P.RowColumn 1.0',
            params: {
              content: [{ library: 'H5P.TrueFalse 1.8', params: {} }],
            },
          },
        }],
      },
    },
  }])];

  const page = new harness.PageContent(config, '42', {}, parent, {
    l10n: { markAsFinished: 'Done' },
    behaviour: config.behaviour,
  });

  assert.equal(page.chapters[0].sections.length, 1);
  assert.equal(page.chapters[0].sections[0].instance, nestedTask);
  assert.equal(page.chapters[0].sections[0].isTask, true);
  assert.equal(page.chapters[0].maxTasks, 1);
  assert.equal(page.chapters[0].tasksLeft, 1);
  assert.deepEqual(harness.taskChecks, [nestedTask]);
});

test('valid saved URL selects its chapter; invalid saved URL falls back to chapter zero', () => {
  const columns = [
    new FakeChild({ subContentId: 'column-1', instances: [], renderedSections: 0 }),
    new FakeChild({ subContentId: 'column-2', instances: [], renderedSections: 0 }),
  ];
  const config = minimalConfig(0);
  config.chapters = [chapterConfig('One', []), chapterConfig('Two', [])];

  const validHarness = createPageHarness({
    instances: columns,
    fragments: { chapter: 'h5p-interactive-book-chapter-column-2', h5pbookid: '42' },
  });
  const validParent = new validHarness.Parent();
  new validHarness.PageContent(config, '42', {}, validParent, {
    l10n: { markAsFinished: 'Done' },
    behaviour: config.behaviour,
  });
  assert.equal(validParent.activeChapter, 1);

  const invalidColumns = [
    new FakeChild({ subContentId: 'column-1', instances: [], renderedSections: 0 }),
    new FakeChild({ subContentId: 'column-2', instances: [], renderedSections: 0 }),
  ];
  const invalidHarness = createPageHarness({
    instances: invalidColumns,
    fragments: { chapter: 'missing', h5pbookid: '42' },
  });
  const invalidParent = new invalidHarness.Parent();
  new invalidHarness.PageContent(config, '42', {}, invalidParent, {
    l10n: { markAsFinished: 'Done' },
    behaviour: config.behaviour,
  });
  assert.equal(invalidParent.activeChapter, 0);
  assert.deepEqual(invalidParent.activeChapterChanges, []);
});

test('a previous state with fewer chapters than current content restores available chapters', () => {
  const columns = [
    new FakeChild({ subContentId: 'column-1', instances: [], renderedSections: 0 }),
    new FakeChild({ subContentId: 'column-2', instances: [], renderedSections: 0 }),
  ];
  const harness = createPageHarness({ instances: columns });
  const parent = new harness.Parent();
  const config = minimalConfig(0);
  config.chapters = [chapterConfig('One', []), chapterConfig('Two', [])];
  const previousState = {
    chapters: [{ state: {}, completed: false, tasksLeft: 0, sections: [] }],
  };

  const page = new harness.PageContent(config, '42', { previousState }, parent, {
      l10n: { markAsFinished: 'Done' },
      behaviour: config.behaviour,
    });
  assert.equal(page.chapters.length, 2);
  assert.equal(page.chapters[1].completed, false);
  assert.deepEqual(Object.keys(harness.runnableCalls[1].instanceContentData.previousState), []);
});

test('PageContent itself tolerates zero chapters and creates an empty container', () => {
  const harness = createPageHarness({ instances: [], hasValidChapters: false });
  const parent = new harness.Parent();
  const config = minimalConfig(0);
  config.chapters = [];
  const page = new harness.PageContent(config, '42', {}, parent, {
    l10n: { markAsFinished: 'Done' },
    behaviour: config.behaviour,
  });

  assert.equal(page.chapters.length, 0);
  assert.equal(page.container.classList.contains('h5p-interactive-book-main'), true);
  assert.equal(page.content.children.length, 0);
});

test('chapter change preloads the target, updates active DOM state, and emits resize', () => {
  const columns = [
    new FakeChild({ subContentId: 'column-1', instances: [], renderedSections: 0 }),
    new FakeChild({ subContentId: 'column-2', instances: [], renderedSections: 0 }),
  ];
  const harness = createPageHarness({ instances: columns });
  const parent = new harness.Parent();
  const redirects = [];
  parent.sideBar.redirectHandler = (chapterId) => redirects.push(chapterId);
  parent.getChapterId = (target) => target.endsWith('column-2') ? 1 : 0;
  const config = minimalConfig(0);
  config.chapters = [chapterConfig('One', []), chapterConfig('Two', [])];
  const page = new harness.PageContent(config, '42', {}, parent, {
    l10n: { markAsFinished: 'Done' },
    behaviour: config.behaviour,
  });

  page.changeChapter(false, {
    chapter: 'h5p-interactive-book-chapter-column-2',
    section: 'top',
  });

  assert.equal(parent.activeChapter, 1);
  assert.deepEqual(parent.progressUpdates, [{ chapterId: 0, changed: true }]);
  assert.deepEqual(redirects, [1]);
  assert.equal(page.columnNodes[0].classList.contains('h5p-interactive-book-current'), false);
  assert.equal(page.columnNodes[1].classList.contains('h5p-interactive-book-current'), true);
  assert.equal(parent.triggerCount('resize'), 1);
  assert.equal(parent.triggerCount('scrollToTop'), 1);
});

test('summary is created during chapter construction and preloaded after the first chapter', () => {
  const task = new FakeChild({ subContentId: 'task', machineName: 'H5P.MultiChoice', isTask: true });
  const column = new FakeChild({ subContentId: 'column-1', instances: [task], renderedSections: 1 });
  const harness = createPageHarness({ instances: [column], hasSummary: true });
  const parent = new harness.Parent();
  const config = minimalConfig(0);
  config.behaviour.displaySummary = true;
  config.chapters = [chapterConfig('One', [{ content: { library: 'H5P.MultiChoice 1.16', params: {} } }])];
  config.l10n = { summaryHeader: 'Summary' };
  const page = new harness.PageContent(config, '42', {}, parent, {
    l10n: { markAsFinished: 'Done' },
    behaviour: config.behaviour,
  });

  assert.equal(page.chapters.length, 2);
  assert.equal(page.chapters[1].isSummary, true);
  assert.equal(page.chapters[1].title, 'Summary');
  assert.equal(page.chapters[1].instance.chapters.length, 1);
  assert.equal(page.chapters[1].instance.addCount, 1);
  assert.equal(page.chapters[1].isInitialized, true);
});

// Execute the accepted containers verbatim; only activities and browser services
// are lightweight doubles from the existing runtime harness.
function rowIntegrationHarness() {
  const harness = createPageHarness();
  const { H5P, document, window } = harness;
  function ContainerDispatcher() {
    this._listeners = new Map();
    this._triggerCounts = new Map();
    this._activityStarted = 0;
  }
  ContainerDispatcher.prototype = Object.create(EventDispatcher.prototype);
  ContainerDispatcher.prototype.triggerXAPIScored = function (score, maxScore, verb) {
    const event = this.createXAPIEventTemplate(verb);
    event.setScoredResult(score, maxScore, this, true, score === maxScore);
    this.trigger('xAPI', event);
  };
  H5P.EventDispatcher = ContainerDispatcher;
  H5P.createTitle = (title) => title;
  H5P.jQuery.extend = Object.assign;
  const createElement = document.createElement.bind(document);
  document.createElement = (tag) => {
    const node = createElement(tag);
    node.style = {};
    return node;
  };
  const context = vm.createContext({ H5P, document, window, console, setTimeout });
  for (const [repo, script] of [
    ['papi-jo-h5p-column', 'scripts/h5p-column.js'],
    ['papi-jo-h5p-row', 'h5p-row.js'],
    ['papi-jo-h5p-rowcolumn', 'scripts/h5p-column.js'],
  ]) {
    const filename = path.resolve(__dirname, '../../..', repo, script);
    vm.runInContext(fs.readFileSync(filename, 'utf8'), context, { filename });
  }
  const activities = new Map();
  const containers = new Map();
  H5P.newRunnable = (content, id, wrapper, skipResize, data = {}) => {
    const machineName = content.library.split(' ')[0];
    let instance;
    if (['H5P.ColumnPapiJo', 'H5P.RowPapiJo', 'H5P.RowColumnPapiJo'].includes(machineName)) {
      instance = new H5P[machineName.slice(4)](content.params, id, data);
      containers.set(content.subContentId, instance);
    }
    else {
      instance = new FakeChild({
        subContentId: content.subContentId, machineName,
        state: data.previousState || { answered: false },
        score: content.params.score || 0, maxScore: content.params.maxScore || 0,
      });
      instance.attach = function ($container) {
        this.attachCount++;
        this.root = $container[0];
        if (content.params.compound) {
          const internal = document.createElement('div');
          internal.classList.add('h5p-column-content');
          this.root.appendChild(internal);
        }
      };
      instance.getScore = () => instance.spec.state.answered ? instance.spec.score : 0;
      instance.getAnswerGiven = () => !!instance.spec.state.answered;
      instance.getXAPIData = () => ({ statement: { id: instance.subContentId } });
      instance.resetTask = () => { instance.resetCount++; instance.spec.state = { answered: false }; };
      activities.set(content.subContentId, instance);
    }
    instance.libraryInfo = { machineName };
    instance.subContentId = content.subContentId;
    instance.contentData = data;
    return instance;
  };
  const URLTools = {
    extractFragmentsFromURL: () => ({}),
    createFragmentsString: (value) => JSON.stringify(value),
    areFragmentsEqual: (a, b, keys) => keys.every((key) => a[key] === b[key]),
  };
  class SideBar {
    constructor() { this.container = new FakeElement('nav'); this.markers = []; }
    updateChapterProgressIndicator() {}
    setSectionMarker(...args) { this.markers.push(args); }
    resetIndicators() { this.markers = []; }
    redirectHandler() {}
  }
  class StatusBar {
    constructor() { this.wrapper = new FakeElement('header'); }
    updateStatusBar() {}
  }
  class Summary extends EventDispatcher {
    addSummaryPage() {}
    setChapters() {}
  }
  const PageContent = loadProductionClass('src/scripts/pagecontent.js', 'PageContent', {
    H5P, document, window, self: window, URLTools, Summary, setTimeout,
  }).Class;
  const Book = loadProductionClass('src/scripts/app.js', 'InteractiveBook', {
    H5P, document, window, self: window, top: window, URLTools, PageContent,
    Cover: class {}, SideBar, StatusBar, Colors: { isBaseColor: () => true },
    H5PIntegration: {}, DOMException, setTimeout,
  }).Class;
  return { ...harness, PageContent, Book, activities, containers };
}

const activity = (id, params = {}, library = 'H5P.MultiChoice 1.16') => ({
  library, subContentId: id, metadata: { title: id }, params,
});
function rowFixture() {
  const columns = [
    activity('left', { content: [{}, activity('b', { score: 2, maxScore: 3 }),
      activity('text', {}, 'H5P.AdvancedText 1.1')] }, 'H5P.RowColumnPapiJo 1.0'),
    activity('right', { content: [activity('c', { score: 4, maxScore: 5, compound: true }), {}] }, 'H5P.RowColumnPapiJo 1.0'),
  ];
  return [
    {}, { content: activity('a', { score: 1, maxScore: 2 }) },
    { useSeparator: 'auto', content: activity('row', { columns: [{}, ...columns.map((content) => ({ content }))] }, 'H5P.RowPapiJo 1.0') },
    { content: activity('d', { score: 8, maxScore: 9 }) }, {},
  ];
}
function integrationConfig(content = rowFixture()) {
  const config = minimalConfig(0);
  config.chapters = [activity('page', { content }, 'H5P.ColumnPapiJo 1.23')];
  return config;
}

test('real custom containers map two columns between ordinary activities, excluding structural and compound internals', () => {
  const h = rowIntegrationHarness();
  const book = new h.Book(integrationConfig(), '42', contentData());
  const chapter = book.chapters[0];
  assert.deepEqual(Array.from(chapter.sections, (s) => s.content.subContentId), ['a', 'b', 'text', 'c', 'd']);
  assert.equal(chapter.maxTasks, 4);
  assert.equal(chapter.tasksLeft, 4);
  for (const section of chapter.sections) {
    const root = h.activities.get(section.content.subContentId).root;
    assert.equal(section.container, root);
    assert.equal(root.id, `h5p-interactive-book-section-${section.content.subContentId}`);
    assert.equal(Object.hasOwn(section.instance, 'attach'), true);
  }
  const nodes = book.pageContent.columnNodes[0].getElementsByClassName('h5p-column-content');
  assert.equal(nodes.length, 7); // five activities, Row root, compound internal
  assert.equal(nodes.filter((n) => n.id).length, 5);
  assert.equal(h.activities.get('c').root.children[0].id, '');
  const Sidebar = loadProductionClass('src/scripts/sidebar.js', 'SideBar', {
    H5P: h.H5P, document: h.document,
  }).Class;
  assert.deepEqual(Array.from(Sidebar.prototype.findSectionsInChapter(chapter), (s) => s.id),
    ['a', 'b', 'text', 'c', 'd'].map((id) => `h5p-interactive-book-section-${id}`));
  const Summary = loadProductionClass('src/scripts/summary.js', 'Summary', {
    H5P: h.H5P, document: h.document,
  }).Class;
  const targets = [];
  const summaryContext = {
    behaviour: {}, l10n: { scoreText: '@score/@maxscore' },
    parent: { contentId: '42', trigger: (name, target) => targets.push(target.section) },
  };
  const summary = Summary.prototype.createSectionList.call(summaryContext,
    chapter.sections.filter((s) => s.isTask), 'page', true);
  summary.sectionElements.forEach((row) => row.children[0].onclick());
  assert.deepEqual(targets, ['a', 'b', 'c', 'd'].map((id) => `h5p-interactive-book-section-${id}`));
  const target = h.activities.get('c').root;
  h.document.getElementById = (id) => nodes.find((n) => n.id === id);
  // Use synchronous timer only for navigation, leaving real container timers alone.
  book.pageContent.redirectSection(target.id);
  assert.equal(target.parentNode.children.some((n) => n.getAttribute('tabindex') === '-1'), true);
});

test('real Book delegates scores once, restores nested state and section progress, then Restart clears them', () => {
  const h = rowIntegrationHarness();
  const book = new h.Book(integrationConfig(), '42', contentData());
  for (const id of ['a', 'b', 'c', 'd']) {
    h.activities.get(id).spec.state.answered = true;
    book.setSectionStatusByID(id, 0);
    book.setSectionStatusByID(id, 0);
  }
  assert.equal(book.chapters[0].tasksLeft, 0);
  assert.equal(book.getScore(), 15);
  assert.equal(book.getMaxScore(), 19);
  const report = book.getXAPIData();
  assert.equal(report.statement.result.score, 15);
  assert.deepEqual(Array.from(report.children[0].children, (c) => c.statement.id), ['a', 'b', 'text', 'c', 'd']);
  const saved = JSON.parse(JSON.stringify(book.getCurrentState()));
  const restored = new h.Book(integrationConfig(), '42', contentData({ previousState: saved }));
  assert.equal(restored.getScore(), 15);
  assert.equal(restored.chapters[0].tasksLeft, 0);
  restored.attach(h.H5P.jQuery(new FakeElement('div')));
  restored.resetTask();
  assert.equal(restored.getScore(), 0);
  assert.equal(restored.getMaxScore(), 19);
  assert.equal(restored.chapters[0].tasksLeft, 4);
  assert.equal(restored.chapters[0].sections.some((s) => s.taskDone), false);
  for (const instance of h.activities.values()) assert.equal(instance.resetCount, 1);
  assert.equal(restored.getCurrentState().chapters[0].sections.some((s) => s.taskDone), false);
});

test('missing saved sections and chapters default to unfinished without changing the state schema', () => {
  const h = rowIntegrationHarness();
  const config = integrationConfig();
  config.behaviour.progressAuto = false;
  config.chapters.push(activity('second', { content: [{ content: activity('e') }] }, 'H5P.ColumnPapiJo 1.23'));
  const book = new h.Book(config, '42', contentData({ previousState: { chapters: [{ sections: [{ taskDone: true }] }] } }));
  assert.equal(book.chapters[0].tasksLeft, 3);
  assert.equal(book.chapters[1].tasksLeft, 1);
  assert.deepEqual(Object.keys(book.getCurrentState().chapters[0].sections[0]), ['taskDone']);
});

test('UUID mismatches, duplicates and missing containers never borrow another activity root', () => {
  const h = createPageHarness();
  const a = new FakeChild({ subContentId: 'actual', machineName: 'H5P.MultiChoice', isTask: true });
  const b = new FakeChild({ subContentId: 'b', machineName: 'H5P.MultiChoice', isTask: true });
  const column = new FakeChild({ subContentId: 'page', instances: [a, b] });
  h.H5P.newRunnable = () => column;
  const config = integrationConfig([{}, { content: activity('authored') }, { content: activity('b') }]);
  const page = new h.PageContent(config, '42', {}, new h.Parent(), { l10n: {}, behaviour: config.behaviour });
  assert.deepEqual(Array.from(page.chapters[0].sections, (s) => s.content.subContentId), ['b']);
  assert.equal(page.chapters[0].maxTasks, 1);
  assert.equal(page.columnNodes[0].getElementsByClassName('h5p-column-content').some((n) => n.id), false);
  const node = new FakeElement();
  node.classList.add('h5p-column-content');
  page.columnNodes[0].appendChild(node);
  const section = page.chapters[0].sections[0];
  section.container = node;
  const duplicate = { ...section, instance: new FakeChild({ subContentId: 'b' }) };
  page.chapters[0].sections.push(duplicate);
  page.injectSectionId(page.chapters[0].sections, page.columnNodes[0]);
  assert.equal(node.id, '');
  page.chapters[0].sections.pop();
  section.content.subContentId = 'wrong';
  page.injectSectionId([section], page.columnNodes[0]);
  assert.equal(node.id, '');
});

test('temporary attach hooks restore inherited methods even when a child throws', () => {
  const h = createPageHarness({ hasValidChapters: false });
  const page = new h.PageContent(minimalConfig(0), '42', {}, new h.Parent(), {});
  const instance = new FakeChild({ subContentId: 'fail' });
  const original = instance.attach;
  assert.throws(() => page.attachChapter({ sections: [{ instance }], instance: {
    attach() { throw new Error('attachment failed'); },
  } }, new FakeElement()), /attachment failed/);
  assert.equal(instance.attach, original);
  assert.equal(Object.hasOwn(instance, 'attach'), false);
});
