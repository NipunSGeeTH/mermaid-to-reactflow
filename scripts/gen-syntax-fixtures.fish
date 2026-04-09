cd /media/sangeeth/storage/mytests/mermaid-reactflwo
mkdir -p tests/fixtures/syntax

function write_fixture --argument-names file header content
  printf "%s\n" $header > $file
  for line in (string split '\n' $content)
    printf "%s\n" $line >> $file
  end
end

write_fixture tests/fixtures/syntax/journey-basic.mmd 'journey' '  title Daily Routine
  section Morning
    Wake up: 5: Me'
write_fixture tests/fixtures/syntax/journey-advanced.mmd 'journey' '  title Adoption
  section Trial
    Sign up: 5: User
  classDef hi fill:#e0f2fe,stroke:#0284c7'
write_fixture tests/fixtures/syntax/journey-malformed.mmd 'journey' '  title Broken
  click A "javascript:alert(1)"'
write_fixture tests/fixtures/syntax/journey-kitchen-sink.mmd 'journey' '  title Sink
  section A
    Step: 3: U
  linkStyle default stroke:#0f172a'

write_fixture tests/fixtures/syntax/gantt-basic.mmd 'gantt' '  title Plan
  dateFormat YYYY-MM-DD
  section Dev
  Task A :a1, 2026-01-01, 3d'
write_fixture tests/fixtures/syntax/gantt-advanced.mmd 'gantt' '  title Advanced
  dateFormat YYYY-MM-DD
  section Dev
  Task A :done, a1, 2026-01-01, 3d
  Milestone :milestone, m1, 2026-01-10'
write_fixture tests/fixtures/syntax/gantt-malformed.mmd 'gantt' '  title Broken
  section Dev
  Bad :b1, 2026-99-99'
write_fixture tests/fixtures/syntax/gantt-kitchen-sink.mmd 'gantt' '  title Sink
  dateFormat YYYY-MM-DD
  section Dev
  A :a1, 2026-01-01, 3d
  B :a2, after a1, 2w'

write_fixture tests/fixtures/syntax/pie-basic.mmd 'pie' '  title Pets
  "Dogs" : 40
  "Cats" : 30'
write_fixture tests/fixtures/syntax/pie-advanced.mmd 'pie showData' '  title Revenue
  "Q1" : 20
  "Q2" : 30'
write_fixture tests/fixtures/syntax/pie-malformed.mmd 'pie' '  title Broken
  not_a_slice'
write_fixture tests/fixtures/syntax/pie-kitchen-sink.mmd 'pie showData' '  title Sink
  "A" : 10
  click A "https://example.com"'

write_fixture tests/fixtures/syntax/mindmap-basic.mmd 'mindmap' '  root((root))
    ChildA
    ChildB'
write_fixture tests/fixtures/syntax/mindmap-advanced.mmd 'mindmap' '  root((Platform))
    UI
      Toolbar
    Engine
      Parser'
write_fixture tests/fixtures/syntax/mindmap-malformed.mmd 'mindmap' '  root((x))
 badindent'
write_fixture tests/fixtures/syntax/mindmap-kitchen-sink.mmd 'mindmap' '  root((Sink))
    A
      B
        C
  classDef c fill:#dcfce7'

write_fixture tests/fixtures/syntax/timeline-basic.mmd 'timeline' '  title Release
  2026-01 : Start'
write_fixture tests/fixtures/syntax/timeline-advanced.mmd 'timeline' '  title Product
  2024 : MVP
  2025 : Beta
  2026 : GA'
write_fixture tests/fixtures/syntax/timeline-malformed.mmd 'timeline' '  title Broken
  nonsense'
write_fixture tests/fixtures/syntax/timeline-kitchen-sink.mmd 'timeline' '  title Sink
  2026-01 : A
  click A "https://example.com"'

write_fixture tests/fixtures/syntax/gitgraph-basic.mmd 'gitGraph' '  commit id:"A"
  commit id:"B"'
write_fixture tests/fixtures/syntax/gitgraph-advanced.mmd 'gitGraph' '  commit id:"A"
  branch feature
  checkout feature
  commit id:"F1"
  checkout main
  merge feature'
write_fixture tests/fixtures/syntax/gitgraph-malformed.mmd 'gitGraph' '  branch
  commit'
write_fixture tests/fixtures/syntax/gitgraph-kitchen-sink.mmd 'gitGraph' '  commit id:"A"
  branch hotfix
  checkout hotfix
  commit id:"H1"'

write_fixture tests/fixtures/syntax/quadrantchart-basic.mmd 'quadrantChart' '  title Reach vs Impact
  x-axis Low --> High
  y-axis Low --> High
  A: [0.7,0.8]'
write_fixture tests/fixtures/syntax/quadrantchart-advanced.mmd 'quadrantChart' '  title Prioritization
  x-axis Effort Low --> Effort High
  y-axis Value Low --> Value High
  P1: [0.2,0.9]
  P2: [0.8,0.6]'
write_fixture tests/fixtures/syntax/quadrantchart-malformed.mmd 'quadrantChart' '  title Broken
  bad token'
write_fixture tests/fixtures/syntax/quadrantchart-kitchen-sink.mmd 'quadrantChart' '  title Sink
  x-axis low --> high
  y-axis low --> high
  A: [0.1,0.2]'

write_fixture tests/fixtures/syntax/requirementdiagram-basic.mmd 'requirementDiagram' '  requirement r1 {
    id: 1
    text: must work
    risk: low
    verifymethod: test
  }'
write_fixture tests/fixtures/syntax/requirementdiagram-advanced.mmd 'requirementDiagram' '  requirement r1 { id: 1 text: alpha risk: low verifymethod: test }
  requirement r2 { id: 2 text: beta risk: med verifymethod: inspection }
  r1 - contains -> r2'
write_fixture tests/fixtures/syntax/requirementdiagram-malformed.mmd 'requirementDiagram' '  requirement bad {'
write_fixture tests/fixtures/syntax/requirementdiagram-kitchen-sink.mmd 'requirementDiagram' '  requirement r1 { id: 1 text: sink risk: low verifymethod: test }
  click r1 "https://example.com"'

write_fixture tests/fixtures/syntax/sankey-basic.mmd 'sankey-beta' '  source,target,value
  A,B,10
  B,C,5'
write_fixture tests/fixtures/syntax/sankey-advanced.mmd 'sankey-beta' '  source,target,value
  Lead,Trial,30
  Trial,Paid,12
  Trial,Drop,18'
write_fixture tests/fixtures/syntax/sankey-malformed.mmd 'sankey-beta' '  source,target
  bad'
write_fixture tests/fixtures/syntax/sankey-kitchen-sink.mmd 'sankey-beta' '  source,target,value
  A,B,10
  B,C,9
  C,D,4'

write_fixture tests/fixtures/syntax/xychart-basic.mmd 'xychart-beta' '  title "Sales"
  x-axis [Jan, Feb]
  bar [10,20]'
write_fixture tests/fixtures/syntax/xychart-advanced.mmd 'xychart-beta' '  title "Traffic"
  x-axis [Mon, Tue, Wed]
  y-axis "Visits" 0 --> 100
  line [12,44,32]
  bar [20,30,60]'
write_fixture tests/fixtures/syntax/xychart-malformed.mmd 'xychart-beta' '  title
  ???'
write_fixture tests/fixtures/syntax/xychart-kitchen-sink.mmd 'xychart-beta' '  title "Sink"
  x-axis [A, B]
  line [1, 2]
  click A "https://example.com"'

write_fixture tests/fixtures/syntax/kanban-basic.mmd 'kanban' '  backlog[Backlog]
  done[Done]'
write_fixture tests/fixtures/syntax/kanban-advanced.mmd 'kanban' '  backlog[Backlog]
  inprogress[In Progress]
  review[Review]
  done[Done]'
write_fixture tests/fixtures/syntax/kanban-malformed.mmd 'kanban' '  ???'
write_fixture tests/fixtures/syntax/kanban-kitchen-sink.mmd 'kanban' '  backlog[Backlog]
  done[Done]
  classDef c fill:#dbeafe'

write_fixture tests/fixtures/syntax/architecture-basic.mmd 'architecture-beta' '  group api(cloud)[API]
  service s1(server)[Gateway] in api'
write_fixture tests/fixtures/syntax/architecture-advanced.mmd 'architecture-beta' '  group cloud(cloud)[Cloud]
  service web(server)[Web] in cloud
  service db(database)[DB] in cloud'
write_fixture tests/fixtures/syntax/architecture-malformed.mmd 'architecture-beta' '  service'
write_fixture tests/fixtures/syntax/architecture-kitchen-sink.mmd 'architecture-beta' '  group x(cloud)[X]
  service y(server)[Y] in x
  click y "https://example.com"'

write_fixture tests/fixtures/syntax/c4-basic.mmd 'C4Context' '  title System Context
  Person(user, "User")
  System(app, "App")'
write_fixture tests/fixtures/syntax/c4-advanced.mmd 'C4Container' '  title Container View
  Person(user, "User")
  System_Boundary(s1, "System") {
    Container(api, "API", "Node")
  }'
write_fixture tests/fixtures/syntax/c4-malformed.mmd 'C4Context' '  ???'
write_fixture tests/fixtures/syntax/c4-kitchen-sink.mmd 'C4Component' '  title Components
  Container_Boundary(c1, "App") {
    Component(a, "Auth")
    Component(b, "Billing")
  }'

echo created syntax fixtures
