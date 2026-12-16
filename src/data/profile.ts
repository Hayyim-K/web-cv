export interface LinkItem {
  label: string
  url: string
}

export const profile = {
  name: 'Vitalii Kukhar',
  role: 'Mobile Developer | iOS & React Native',
  location: 'Genova, IT',
  email: 'kukhar.vitaly@gmail.com',
  links: [
    { label: 'App Store', url: 'https://apps.apple.com/pt/developer/vitalii-kukhar/id1693449151?l=en-GB' },
    { label: 'GitHub', url: 'https://github.com/Hayyim-K' },
    { label: 'CodeWars', url: 'https://www.codewars.com/users/Hayyim-K' },
  ] as LinkItem[],
  summary:
    'Mobile developer with commercial experience developing and maintaining React Native and Expo applications for iOS and Android. Worked on a football club app and a fitness app, implementing navigation, interactive interfaces, API integration, form validation, and native calendar synchronization. Background in native iOS development with Swift and experience maintaining a React and Next.js website.',
  employer: '1648 Factory, Germany — Frontend & Mobile Developer',
  education: [
    {
      text: 'Bachelor’s and Specialist degrees, completed postgraduate studies',
      note: 'State University of Engineering and Economics',
    },
    {
      text: 'Courses as a beginner iOS developer',
      note: 'SwiftBook, Alex Efimov',
      url: 'https://telegra.ph/Diploma-of-additional-education-04-09',
    },
    {
      text: 'iOS Machine Learning with Core ML2 and Swift 5',
      note: 'Udemy, Karoly Nyisztor',
      url: 'https://telegra.ph/iOS-Machine-Learning-with-Core-ML2-and-Swift5-04-09',
    },
    {
      text: 'Real Time Chat App (Swift 5 + Firebase) — 2023',
      note: 'iOS Academy, Afraz Siddiqui',
      url: 'https://telegra.ph/Real-Time-Chat-App-Swift-5--Firebase---2023-04-09',
    },
  ] as { text: string; note: string; url?: string }[],
  languages: [
    { text: 'English — B2.1', note: 'Certificate of English B2.1 level, Lingoda school', url: 'https://telegra.ph/Certificate-of-English-B21-level-04-10' },
    { text: 'Ukrainian' },
    { text: 'Russian' },
  ] as { text: string; note?: string; url?: string }[],
}
