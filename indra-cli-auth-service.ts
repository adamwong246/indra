import { adjectives, nouns, verbs, adverbs } from './word-lists';

export interface TestUserConfig {
  email: string;
  password: string;
  name: string;
  environment: string;
}

export class AuthService {
  private adjectives = adjectives;
  private nouns = nouns;
  private verbs = verbs;
  private adverbs = adverbs;

  generateTestUser(config: any): TestUserConfig {
    const randomAdjective = this.adjectives[Math.floor(Math.random() * this.adjectives.length)];
    const randomNoun = this.nouns[Math.floor(Math.random() * this.nouns.length)];
    const randomVerb = this.verbs[Math.floor(Math.random() * this.verbs.length)];
    const randomAdverb = this.adverbs[Math.floor(Math.random() * this.adverbs.length)];
    const timestamp = Date.now();
    
    const email = `${timestamp}-${randomAdjective}-${randomNoun}-${randomVerb}-${randomAdverb}${config.testUser.emailDomain}`;
    const password = config.testUser.password;
    const name = `${randomAdjective} ${randomNoun}`;
    
    return {
      email,
      password,
      name,
      environment: 'test'
    };
  }

  getTestUserExamples(config: any): string[] {
    const emailPattern = config.testUser.emailPattern;
    const emailDomain = config.testUser.emailDomain;
    const password = config.testUser.password;
    
    return [
      `📋 Recently created test users (test):\n`,
      `Test users follow the pattern: ${emailPattern}${emailDomain}`,
      `Password for all test users: ${password}\n`,
      'Example test users:',
      `  1732039200000-happy-tiger-running-quickly${emailDomain}`,
      `  1732039201000-brave-eagle-flying-swiftly${emailDomain}`,
      `  1732039202000-clever-river-flowing-calmly${emailDomain}`,
      `  1732039203000-swift-mountain-standing-boldly${emailDomain}`,
      `  1732039204000-bright-ocean-waving-gently${emailDomain}`,
      `  1732039205000-curious-dolphin-swimming-gracefully${emailDomain}`,
      `  1732039206000-daring-dragon-flying-fearlessly${emailDomain}`,
      `  1732039207000-elegant-phoenix-rising-beautifully${emailDomain}`,
      `  1732039208000-fierce-lion-roaring-powerfully${emailDomain}`,
      `  1732039209000-graceful-swan-gliding-seriously${emailDomain}`,
      '\n💡 To create a new test user:',
      '   indra auth create-test-user',
      `\n💡 To login with a test user:`,
      `   indra auth login --email "happy-tiger-running-quickly${emailDomain}" --password "${password}"`
    ];
  }
}
