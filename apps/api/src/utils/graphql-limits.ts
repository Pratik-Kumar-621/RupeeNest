import { GraphQLError, type ValidationRule } from 'graphql';

export const queryLimits: ValidationRule = (context) => {
  let depth = 0;
  let fields = 0;
  let fragmentSpreads = 0;
  let rejected = false;
  return {
    Field: {
      enter() {
        depth += 1;
        fields += 1;
        if (!rejected && depth > 12) {
          rejected = true;
          context.reportError(new GraphQLError('The query exceeds the maximum depth of 12 fields'));
        } else if (!rejected && fields > 200) {
          rejected = true;
          context.reportError(new GraphQLError('The query exceeds the maximum of 200 fields'));
        }
      },
      leave() { depth -= 1; },
    },
    FragmentSpread: {
      enter() {
        fragmentSpreads += 1;
        if (!rejected && fragmentSpreads > 25) {
          rejected = true;
          context.reportError(new GraphQLError('The query exceeds the maximum of 25 fragment spreads'));
        }
      },
    },
  };
};
