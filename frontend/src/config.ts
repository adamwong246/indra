export const frontendConfig = {
  environments: {
    test: {
      apiUrl: 'https://kdll1o9svh.execute-api.us-east-1.amazonaws.com/prod/',
      frontendUrl: 'https://d9hox9ty0gcj6.cloudfront.net',
    },
    prod: {
      // These will be populated after deploying the prod stack
      apiUrl: '',
      frontendUrl: '',
    }
  }
}
