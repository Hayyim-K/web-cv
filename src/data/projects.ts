import media from './media.generated.json'
import type { LinkItem } from './profile'

export type Kind = 'commercial' | 'open-source' | 'practice' | 'app-store' | 'course' | 'experiment'

export type IconId =
  | 'ball' | 'goal' | 'kettlebell' | 'newspaper' | 'typewriter' | 'manicule'
  | 'polyhedron' | 'gnome' | 'ear' | 'abacus' | 'cards' | 'arch'
  | 'envelope' | 'eye' | 'target' | 'flame' | 'numbers' | 'tent' | 'cabinet'

export interface MediaImage {
  src: string
  kind: 'screen' | 'video' | 'art' | string
  width: number
  height: number
}

export interface Project {
  id: string
  title: string
  kind: Kind
  /** Small caption under the title. */
  label: string
  /** 1 = front row, 2 = background (course work, small experiments). */
  tier: 1 | 2
  icon: IconId
  /** One or two sentences for the hover card. */
  tagline: string
  /** Full text from the CV, one string per paragraph. */
  body: string[]
  tech: string[]
  links: LinkItem[]
  /** Which image the hover card shows first. */
  cover?: number
  images: MediaImage[]
  appIcon: string | null
}

type ProjectInput = Omit<Project, 'images' | 'appIcon'>

const KIND_LABEL: Record<Kind, string> = {
  commercial: 'Commercial · 1648 Factory',
  'open-source': 'Open source',
  practice: 'Practice',
  'app-store': 'Personal · App Store',
  course: 'Course project',
  experiment: 'Experiments',
}
export const kindLabel = (k: Kind) => KIND_LABEL[k]

const list: ProjectInput[] = [
  {
    id: 'preussen-app',
    title: 'SC Preußen Münster App',
    kind: 'commercial',
    label: 'React Native · Expo · iOS & Android',
    tier: 1,
    icon: 'ball',
    cover: 1,
    tagline:
      'Football club app for iOS and Android with match coverage, news, statistics, fan predictions, calendar sync, and an in-app game.',
    body: [
      'Developed interfaces with React Native, TypeScript, Expo, and NativeWind. Worked with Expo Router Stack and Tabs navigation, nested layouts, and dynamic routes.',
      'Built vertical and horizontal FlatLists, modals, and WebView screens. Used Expo Image for image rendering and preloading, expo-font for custom fonts, and expo-splash-screen for app startup.',
      'Created a collapsing header with parallax and scroll-driven animations using React Native Reanimated. Built gesture-based controls with Gesture Handler and Skia, carousels with react-native-reanimated-carousel, and PieChart and BarChart visualizations with react-native-gifted-charts.',
      'Worked with REST APIs, TanStack Query, and Axios for data fetching, pagination, and loading states. Implemented match schedule synchronization with native iOS and Android calendars using expo-calendar, including permissions, calendar creation, event reminders, manual and automatic updates, and calendar removal.',
      'Implemented Dynamic Island and Live Activities using Swift, ActivityKit, WidgetKit, and SwiftUI, with a React Native NativeModules bridge to start, update, and end activities from JavaScript.',
    ],
    tech: [
      'React Native', 'TypeScript', 'JavaScript', 'Expo', 'NativeWind', 'Expo Router', 'FlatList', 'WebView',
      'Expo Image', 'Reanimated', 'Gesture Handler', 'Skia', 'Reanimated Carousel', 'Gifted Charts',
      'REST APIs', 'TanStack Query', 'Axios', 'expo-calendar', 'Swift', 'SwiftUI', 'ActivityKit', 'WidgetKit',
      'NativeModules',
    ],
    links: [
      { label: 'App Store', url: 'https://apps.apple.com/de/app/sc-preu%C3%9Fen-m%C3%BCnster/id6747702715' },
      { label: 'Video', url: 'https://youtu.be/Tdt04ZoFo2M' },
    ],
  },
  {
    id: 'preussen-game',
    title: 'Preußen Soccer — in-app game',
    kind: 'commercial',
    label: 'react-native-game-engine · Matter.js',
    tier: 1,
    icon: 'goal',
    tagline:
      'Game mechanics inside the club app: physics, collisions, levels, collectibles, animations, and audio feedback.',
    body: [
      'Developed Game mechanics with react-native-game-engine and Matter.js, including physics, collisions, levels, collectibles, animations, and audio feedback.',
    ],
    tech: ['React Native', 'TypeScript', 'react-native-game-engine', 'Matter.js', 'Figma'],
    links: [
      { label: 'Video', url: 'https://youtu.be/oof2O67Ksn8' },
      { label: 'Figma', url: 'https://www.figma.com/design/qvS3qgpXaFcOialIWLRH02/Preussen-Soccer?node-id=78-143' },
    ],
  },
  {
    id: 'vyonic',
    title: 'Vyonic',
    kind: 'commercial',
    label: 'React Native · forms & validation',
    tier: 1,
    icon: 'kettlebell',
    cover: 1,
    tagline: 'Fitness app with training programs, availability scheduling, assessments, and progress tracking.',
    body: [
      'Built a reusable live validation checklist in React Native and TypeScript, integrated with React Hook Form and Zod. Added password rules, confirmation checks, and E.164 phone validation with country-code checks across registration, password reset, onboarding, and account settings.',
      'Created day and time-slot pickers, selection chips, and popup menus using FlatList, React Native Modal, and NativeWind. Connected training availability controls to forms and added localized text with react-i18next.',
      'Improved input focus behavior, program completion feedback, logout confirmation, and support links using React Native Alert and Linking.',
    ],
    tech: ['React Native', 'TypeScript', 'React Hook Form', 'Zod', 'FlatList', 'NativeWind', 'react-i18next'],
    links: [{ label: 'App Store', url: 'https://apps.apple.com/no/app/vyonic-life/id6795037072' }],
  },
  {
    id: 'preussen-web',
    title: 'SC Preußen Münster Website',
    kind: 'commercial',
    label: 'React · Next.js · Tailwind',
    tier: 1,
    icon: 'newspaper',
    tagline: 'Football club website with news, team information, fan services, and business content.',
    body: [
      'Maintained and extended the site with React, Next.js App Router, TypeScript, and Tailwind CSS. Reworked desktop and mobile navigation, built reusable content components and dynamic routes, and updated German and English content with next-intl.',
      'Worked with Storyblok content and rich-text rendering, API-backed team data, Embla carousels, embedded maps, and PDF viewing with react-pdf. Built a chatbot interface connected to the existing API.',
      'Added Cypress end-to-end tests for content, localization, and mobile layouts; fixed UI issues and updated Next.js and React dependencies for security maintenance.',
    ],
    tech: [
      'React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'next-intl', 'Storyblok', 'Embla Carousel', 'react-pdf',
      'Cypress', 'REST APIs',
    ],
    links: [{ label: 'Website', url: 'https://preussen.1648.tech/de/news' }],
  },
  {
    id: 'ai-dev',
    title: 'AI-Assisted Development',
    kind: 'practice',
    label: 'Claude Code · Codex · MCP',
    tier: 1,
    icon: 'typewriter',
    tagline: 'Claude Code configured for the club website; Codex used to plan, implement, and verify Swift/UIKit updates.',
    body: [
      'Configured Claude Code for the SC Preußen Münster website with repository-specific instructions, reusable skills, and a Storyblok MCP integration. Set up scoped permissions, automated checks, and a separate review agent for larger changes.',
      'Used Codex to plan, implement, and verify updates to existing Swift/UIKit apps, including simulator UI tests and release builds.',
    ],
    tech: ['Claude Code', 'Codex', 'MCP', 'Storyblok', 'Swift', 'UIKit', 'UI Tests'],
    links: [],
  },
  {
    id: 'hintkit',
    title: 'HintKit',
    kind: 'open-source',
    label: 'Swift package · UIKit',
    tier: 1,
    icon: 'manicule',
    tagline: 'Open-source Swift package for contextual UIKit hints with adaptive placement and configurable animations.',
    body: [
      'Built and published an open-source Swift package for contextual UIKit hints with adaptive placement and configurable animations. Integrated it into two iOS apps.',
    ],
    tech: ['Swift', 'UIKit', 'Swift Package Manager'],
    links: [{ label: 'GitHub', url: 'https://github.com/Hayyim-K/HintKit' }],
  },
  {
    id: 'ar-shape',
    title: 'AR Perfect Shape',
    kind: 'app-store',
    label: 'ARKit · RealityKit · SceneKit',
    tier: 1,
    icon: 'polyhedron',
    cover: 1,
    tagline: 'Placing geometric shapes in the surrounding space: mathematically generated models, built vertex by vertex in AR.',
    body: [
      'The user selects a geometric shape from the list and places it on a horizontal or vertical surface. The shapes are programmatically generated: there are software models whose parameters are mathematically described and interrelated. The app tracks the user’s touch and, using raycasting, determines the point in space where the shape will be constructed.',
      'First, points (spheres from RealityKit) are placed in space, representing the vertices of the shape. These points are taken from the model and assigned the necessary coordinates depending on the type of surface and position in space. Then, lines of the required length are placed between the points. These lines are generated using SceneKit and converted to modelEntity for use in ARKit and RealityKit. The lines are placed in space and processed using vector math to determine the correct position relative to the points and the plane on which they are located.',
      'I am currently working on the idea of allowing users to edit the parameters of the shape at their discretion. In the future, I plan to add even more diverse shapes.',
    ],
    tech: ['Swift', 'UIKit', 'RealityKit', 'ARKit', 'SceneKit'],
    links: [{ label: 'App Store', url: 'https://apps.apple.com/us/app/ar-perfect-shape/id6578450590' }],
  },
  {
    id: 'gnome',
    title: 'Catch the Gnome by the Nose',
    kind: 'app-store',
    label: 'AR game · Game Center',
    tier: 1,
    icon: 'gnome',
    cover: 1,
    tagline: 'An AR game: place the gnome, then guess its height. Miss, and you lose health; guess right, and the gnome does.',
    body: [
      'The user places an entity on a horizontal surface by touching the screen at the point where they want to place it. With the next tap, they must guess the entity’s height. Depending on the error’s magnitude, the user loses health. If it is guessed correctly, the gnome loses health.',
      'The app features programmatically implemented modelEntity animation, which was pre-processed using Reality Composer Pro. It also includes the implementation of 3D text, a storage manager for storing scores using User Defaults, and Game Center integration with various achievements.',
    ],
    tech: ['Swift', 'UIKit', 'GameKit', 'ARKit', 'RealityKit', 'Reality Composer Pro', 'UserDefaults'],
    links: [{ label: 'App Store', url: 'https://apps.apple.com/us/app/grab-the-gnome-by-the-nose/id6599855507' }],
  },
  {
    id: 'ear-postcard',
    title: 'EarPullingPostcard',
    kind: 'app-store',
    label: 'PencilKit · Photos · Face ID',
    tier: 1,
    icon: 'ear',
    tagline: 'Original birthday wishes: take a photo, draw on it with PencilKit, and send it on.',
    body: [
      'The app features the ability to add photos from the library, resize them, draw on them using PencilKit, and then share them via UIActivityViewController. The app also includes functionality for programmatic screenshot capture, image cropping, and experimental work with filters, which were not included in the final version of the app.',
      'Additionally, at Apple’s request, Parental Controls and Biometric Authentication (Face ID / Touch ID) were implemented.',
    ],
    tech: ['Swift', 'UIKit', 'PencilKit', 'Photos', 'CoreImage', 'LocalAuthentication', 'AudioToolbox'],
    links: [{ label: 'App Store', url: 'https://apps.apple.com/pt/app/earpullingpostcard/id6461267864?platform=iphone' }],
  },
  {
    id: 'math-kids',
    title: 'Math Kids Game',
    kind: 'app-store',
    label: 'UIKit · UserDefaults',
    tier: 1,
    icon: 'abacus',
    cover: 1,
    tagline: 'A mathematical game for children: modes, difficulty levels, a timer, and a table of progress.',
    body: [
      'The game aids in developing arithmetic skills in children, featuring various modes and levels of difficulty. It includes a timer. Incorrect answers result in health loss, but mistakes can be corrected during gameplay. Results from each game session are recorded in a table to track progress.',
      'Data transfer between view controllers is handled exclusively through completion handlers. There is a StorageManager that utilizes UserDefaults to encode data into JSON for storing and displaying the progress table.',
    ],
    tech: ['Swift', 'UIKit', 'UserDefaults', 'JSON'],
    links: [{ label: 'App Store', url: 'https://apps.apple.com/pt/app/math-kids-game/id6467006533?platform=iphone' }],
  },
  {
    id: 'hayyim21',
    title: 'Hayyim’s 21',
    kind: 'app-store',
    label: 'UIKit · Firebase',
    tier: 1,
    icon: 'cards',
    tagline: 'A card game for up to seven players at once.',
    body: [
      'The main task of this application was to implement a collectionView inside a custom tableViewCell with proper data passing. It also allows up to seven players to play simultaneously. Additionally, it includes caching and network functionality using Firebase, along with some basic animations.',
    ],
    tech: ['Swift', 'UIKit', 'AudioToolbox', 'Firebase'],
    links: [{ label: 'App Store', url: 'https://apps.apple.com/pt/app/hayyims-21/id6450484387' }],
  },
  {
    id: 'synagogues',
    title: 'VR Synagogues Storage',
    kind: 'app-store',
    label: 'UIKit · WebKit',
    tier: 1,
    icon: 'arch',
    cover: 1,
    tagline: 'Virtual tours of synagogues.',
    body: ['Virtual tours of synagogues, built with UIKit, WebKit, and table views.'],
    tech: ['Swift', 'UIKit', 'WebKit'],
    links: [{ label: 'App Store', url: 'https://apps.apple.com/pt/app/vr-synagogues-storage/id6450954858' }],
  },
  {
    id: 'wildfires',
    title: 'Space Wildfires',
    kind: 'experiment',
    label: 'SpriteKit · CoreMotion',
    tier: 1,
    icon: 'flame',
    tagline: 'A 9-level game: put out fires with a water capsule while gravity and storm clouds get in the way.',
    body: [
      'This is a 9-level game where the player must extinguish fires using a water capsule. Technically, the capsule is a sphere with physical properties, like other objects in the game. The player’s goal is to hit the targets. Gravity affects the sphere, and on its way to the targets, clouds and storm clouds obstruct its path.',
      'The player can influence the sphere’s movement using turbulence buttons (which lift the sphere up and to the side) and evaporation (which resets the sphere to its starting position). The interaction between the sphere and the game world objects affects the player’s score. Each level is unique, with changes in gravity direction, the number of clouds, and the cost of object interactions. Additionally, fires (the targets) will keep reappearing if they aren’t extinguished in time.',
      'All physics and animations are built using the SpriteKit framework. CoreMotion is also used to read accelerometer data.',
    ],
    tech: ['Swift', 'UIKit', 'SpriteKit', 'CoreMotion', 'UserDefaults'],
    links: [{ label: 'Video', url: 'https://youtube.com/playlist?list=PL6_bLzYER11JlO6NQVzz1HTIVA1ENreyB' }],
  },
  {
    id: 'space-range',
    title: 'Space Shooting Range',
    kind: 'experiment',
    label: 'ARKit · RealityKit · Combine',
    tier: 2,
    icon: 'target',
    tagline: 'The entity appears here and there; shoot balls at it, and when hit, it falls and disappears.',
    body: [
      'The entity appears here and there, and the user must shoot balls at it. When hit, the entity falls and disappears.',
      'The application is under development. It involves working with anchors, plane detection, raycasting, generating and configuring entities, their physical properties, mass, materials, friction, and restitution. Collision tracking, entity animation, and user camera position tracking are also implemented. Work with 3D text. Changing and determining the position of entities in space.',
    ],
    tech: ['Swift', 'UIKit', 'RealityKit', 'ARKit', 'Combine', 'Reality Composer Pro'],
    links: [{ label: 'Video', url: 'https://youtube.com/shorts/8d7YOkFdNNY' }],
  },
  {
    id: 'messenger',
    title: 'Messenger',
    kind: 'course',
    label: 'iOS Academy course · Firebase',
    tier: 2,
    icon: 'envelope',
    tagline: 'Registration via Google, Facebook, and email; send and receive messages, locations, photos, and videos.',
    body: [
      'Registration via Google, Facebook, and email has been implemented. Users can send and receive messages, locations, photos, and videos.',
    ],
    tech: [
      'Swift', 'UIKit', 'Firebase', 'GoogleSignIn', 'Facebook Login', 'SDWebImage', 'JGProgressHUD',
      'InputBarAccessoryView', 'MessageKit', 'AVKit', 'Photos', 'MapKit', 'CoreLocation',
    ],
    links: [{ label: 'Video', url: 'https://youtu.be/M70AYcYPTaU' }],
  },
  {
    id: 'ml',
    title: 'ML',
    kind: 'course',
    label: 'Udemy course · Core ML · Vision',
    tier: 2,
    icon: 'eye',
    tagline: 'Rectangle detection, face detection, barcode detection, text detection, and more.',
    body: ['Rectangle detection, face detection, barcode detection, text detection, etc. Built with UIKit, NaturalLanguage, Vision, CoreML, ImageIO, TabularData, and Create ML.'],
    tech: ['Swift', 'UIKit', 'CoreML', 'Vision', 'NaturalLanguage', 'ImageIO', 'TabularData', 'Create ML'],
    links: [{ label: 'Video', url: 'https://youtube.com/shorts/AfYiVDBS-JY' }],
  },
  {
    id: 'numbers',
    title: 'NumbersApiApp',
    kind: 'experiment',
    label: 'UIKit · Alamofire',
    tier: 2,
    icon: 'numbers',
    tagline: 'Asks one server about a number, asks another to translate the answer from English to Ukrainian.',
    body: [
      'An application that generates a request to a server, retrieves data, then sends the data to another server for translating text from English to Ukrainian, and returns the translated result.',
    ],
    tech: ['Swift', 'UIKit', 'Alamofire', 'REST APIs'],
    links: [{ label: 'Video', url: 'https://youtube.com/shorts/PoW9W_k5fjc' }],
  },
  {
    id: 'cirque',
    title: 'Le cirque des monstres',
    kind: 'experiment',
    label: 'Game for Mac · Cocoa',
    tier: 2,
    icon: 'tent',
    tagline: 'First steps in Swift: a board game like Snakes and Ladders, for two to five players.',
    body: ['First steps in Swift. A simple board game similar to Snakes and Ladders, supporting two to five players.'],
    tech: ['Swift', 'Foundation', 'Cocoa'],
    links: [{ label: 'Video', url: 'https://youtu.be/4kOEFE6nv8s' }],
  },
  {
    id: 'cabinet',
    title: 'Cabinet of Curiosities',
    kind: 'experiment',
    label: 'Other tools on the workbench',
    tier: 2,
    icon: 'cabinet',
    tagline: 'Other things I have worked with: Core Data, Realm, Core Animation, Spring, SwiftUI.',
    body: ['Other: CoreData, Realm, CoreAnimation, Spring, SwiftUI.'],
    tech: ['CoreData', 'Realm', 'CoreAnimation', 'Spring', 'SwiftUI'],
    links: [],
  },
]

const manifest = media as Record<string, { icon: string | null; images: MediaImage[] }>

export const projects: Project[] = list.map((p) => ({
  ...p,
  images: manifest[p.id]?.images ?? [],
  appIcon: manifest[p.id]?.icon ?? null,
}))

export const projectById = Object.fromEntries(projects.map((p) => [p.id, p])) as Record<string, Project>

export function coverImage(p: Project): MediaImage | undefined {
  return p.images[p.cover ?? 0] ?? p.images[0]
}
