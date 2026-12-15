export const resolvers = {
  Query: {
    health: () => "OK",
    hello: () => "Welcome to RupeeNest API!",
  },

  Mutation: {
    ping: () => "Pong!",
  },
};
