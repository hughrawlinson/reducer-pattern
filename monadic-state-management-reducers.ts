/**
 * Monadic state management came up as a topic in Basti's excellent
 * Cyanite-Talk on Functional Programming. The question can be summarized as:
 *
 * In code, objects go through state transitions necessarily as part of business
 * practices - does that not render it impractical to contend with immutable
 * state? Would we not end up in a situation with an "old" analysis job
 * pre-analysis, and a "new" analysis job variable?
 *
 * This document attempts to explain *one* way of addressing this problem, in
 * Javascript (though it applies in other languages too).
 *
 * The "reducer" pattern was popular in the "functional reactive programming"
 * segment of frontend development in the mid-late 2010s. The context in which
 * it became popular is interesting - it was a time when state was stored in an
 * object-oriented manner in Javascript memory - or worse, in just various
 * attributes distributed around the DOM. A pervasive problem at the time was
 * that state would easily get out of sync. An operation might apply a change in
 * one location and either forget to apply the same change elsewhere, or be
 * interrupted by a thrown Error, or the user closing their browser tab with
 * data partially persisted to storage.
 *
 * The reducer pattern came from Functional Programming to address these
 * problems.
 *
 * It starts with a single object representing the state of the application.
 */

const initialState: State = { stateName: "FreshState" };

/**
 * It can help to think of the state object as "the state of the world". All the
 * state that the program is concerned with is in this object. Since we're in
 * Typescript, and considering functional programming has strong links to
 * "strongly typed" programming paradigms, we can give the state object a type
 * that represents every valid state of the entire program.
 *
 * Each state has a "stateName" to make it explicit what state we're in. This
 * isn't mandatory in the reducer pattern, but it helps to keep things clear.
 *
 * The reducer pattern is related to, but not the same as, a finite state
 * machine, which (combined with a Reader monad) is another way of managing
 * shared state in functional programming.
 *
 * In this example, we'll implement a basic reverse-polish-notation calculator
 * using the reducer pattern.
 *
 * This calculator works by having the user first input an operator, a simple
 * add, subtract, multiply, or divide command. Because these operators don't
 * have commutative, we will
 *
 * The reducer pattern works by "dispatching" various different predefined
 * "actions" to transition the state from one valid state into another. To start
 * with, we define the states of the calculator.
 */

/**
 * We need an initial fresh state that the calculator is in when it's
 * instantiated. It doesn't contain any real data yet.
 */
type FreshState = {
  stateName: "FreshState";
};

/**
 * The user of the calculator will first enter an operator. Therefore we'll need
 * to represent a program state with an operator. This state contains an
 * operator, as well as the stateName.
 */
type FirstOperandPending = {
  stateName: "FirstOperandPending";
  operator: Operator;
};

/**
 * We also define a simple union of literals that will represent our operators.
 */
type Operator = "+" | "-" | "*" | "/";

/**
 * After entering the operator, the user will enter the first operand, so we'll
 * add a new state that includes the operand.
 */
type SecondOperandPending = {
  stateName: "SecondOperandPending";
  operator: Operator;
  operand: number;
};

/**
 * When the user enters the second operand, we'll immediately perform the
 * calculation and put the calculator into a state that represents the result of
 * the action
 */
type ResolvedState = {
  stateName: "Resolved";
  operand: number;
};

/**
 * There are cases when a user can create an invalid state. For example, if they
 * were to press an operand button when there is no operator. We'll create an
 * "Error" state to handle this case.
 *
 * Don't worry, this doesn't brick the calculator - shortly you will see "the
 * Clear action", which will resolve this problem.
 */
type ErrorState = {
  stateName: "Error";
  errorMessage: string;
};

/**
 * Now that we have all of our states defined as types, we group them together
 * into one single "discriminated union" type (a common Typescript pattern) that
 * represents an object that is any one of the states.
 */
type State =
  | FreshState
  | FirstOperandPending
  | SecondOperandPending
  | ResolvedState
  | ErrorState;

/**
 * Great! We have all the valid states of our calculator implemented. But now we
 * need a way to transition the state object from one state to another.
 *
 * The reducer pattern's answer to this question is "actions".
 *
 * If you imagine your program state as a state machine graph with the states
 * represented as nodes, then "actions" are the edges between nodes - the ways
 * in which any given state can transition into another state. Every time the
 * user presses a button on the calculator, they perform an action.
 *
 * The first action a user will perform is to input an operator.
 */

type InputOperatorAction = {
  type: "InputOperatorAction";
  operator: Operator;
};

/**
 * A user will also input operands. We don't care about whether the user inputs
 * a first operand or a second operand - that is dictated by the current state.
 */
type InputOperandAction = {
  type: "InputOperandAction";
  operand: number;
};

/**
 * We'll add an additional action that the user can use to clear the state of
 * the calculator - the "CE" button on calculators, though I don't know what
 * "CE" means. Maybe 'clear' something. There's no additional data that comes
 * with this action, so it only has a type.
 */
type InputClearAction = {
  type: "InputClearAction";
};

/**
 * We'll gather the actions into a discriminated union, just like the states.
 */

type Action = InputOperatorAction | InputOperandAction | InputClearAction;

/**
 * Now we need to have a way to apply the actions to the state. Strictly
 * speaking, *this function* is the "reducer".
 *
 * You can think of this function as the *only* way that your application state
 * can change. The reducer *applies* actions to an existing state, and it does
 * so in a purely functional manner. The new state that's returned by the
 * reducer represents the new state of the program. To put that another way -
 * every valid state transition in your program is exhaustively defined in a
 * pure functional manner in this function.
 *
 * The value in this approach is that it precludes the possibility of many bugs
 * related to state getting out of sync in different parts of the code.
 *
 * Lets step through the structure.
 *
 * The reducer accepts two parameters
 *
 * @param state - The prexisting state of the application
 * @param action - The action the user performs on the state
 */
function reducer(state: State = initialState, action: Action): State {
  /**
   * The reducer must handle any action that can be performed. Therefore, we'll
   * switch on the Action.type value.
   */
  switch (action.type) {
    /**
     * When the user hits the clear button, regardless of the current state of
     * the calculator, the new state of the calculator will be the same -
     * FreshState.
     */
    case "InputClearAction":
      return { stateName: "FreshState" };
    /**
     * Next lets handle what happens when a user inputs an operand.
     */
    case "InputOperandAction":
      /**
       * If the first operand is pending, then we transition to the
       * SecondOperandPending state with the operand saved
       */
      if (state.stateName === "FirstOperandPending") {
        return {
          ...state,
          stateName: "SecondOperandPending",
          operand: action.operand,
        };
      } else if (state.stateName === "SecondOperandPending") {
        /**
         * If the first operand is already there and we're waiting for the
         * second, we'll perform the calculation and transition to the Resolved
         * state.
         */
        state.stateName;
        return {
          stateName: "Resolved",
          operand: doCalculation(state.operator, state.operand, action.operand),
        };
      } else {
        /**
         * The InputOperandAction is invalid in all other states, so we'll return
         * an error.
         */
        return {
          stateName: "Error",
          errorMessage: `InputOperandAction invalid in state ${state.stateName}`,
        };
      }

    /**
     * The operator must be specified before operands are input. Therefore it
     * can happen either from the FreshState or the ResolvedState.
     */
    case "InputOperatorAction":
      if (state.stateName === "FreshState") {
        return {
          stateName: "FirstOperandPending",
          operator: action.operator,
        };
      } else if (state.stateName === "Resolved") {
        /**
         * If the result of a previous calculation is already stored in the
         * operand slot, we will allow the user to specify an operator and take
         * them directly to the SecondOperandPending state. If they didn't want
         * to use the result, they would use the InputClearAction.
         */
        return {
          // Spread the existing state to preserve the operand
          ...state,
          stateName: "SecondOperandPending",
          operator: action.operator,
        };
      } else {
        /**
         * There are no other states that support the InputOperatorAction, so
         * lets return an error state
         */
        return {
          stateName: "Error",
          errorMessage: `InputOperatorAction is not valid in state ${state.stateName}`,
        };
      }
    /**
     * Technically the type system has already handled the case where an invalid
     * action is passed in. We also should have a linting rule set up to ensure
     * that this switch statement is exhaustive - if a future programmer
     * (including possibly ourselves) adds an extra Action without handling it
     * in the reducer, the reducer could return undefined. That'
     */
    default:
      return {
        stateName: "Error",
        errorMessage: "An invalid state transition was applied",
      };
  }
}

/**
 * Here's the implementation of the calculate function, the "core business
 * logic" of our application.
 */
function doCalculation(
  operator: Operator,
  firstOperand: number,
  secondOperand: number,
) {
  switch (operator) {
    case "+":
      return firstOperand + secondOperand;
    case "-":
      return firstOperand - secondOperand;
    case "*":
      return firstOperand * secondOperand;
    case "/":
      return firstOperand / secondOperand;
  }
}

/**
 * We now have all the necessary components of our reducer in place. Lets see it
 * in action!
 */

describe("reducer", () => {
  it("should add one and one", () => {
    const initialState: State = { stateName: "FreshState" };
    const secondState: State = reducer(initialState, {
      type: "InputOperatorAction",
      operator: "+",
    });
    const thirdState: State = reducer(secondState, {
      type: "InputOperandAction",
      operand: 1,
    });
    const finalState: State = reducer(thirdState, {
      type: "InputOperandAction",
      operand: 1,
    });

    /**
     * We'll see this pattern of assertions repeat a lot - lets extract a
     * function...
     */
    expect(finalState.stateName).toBe("Resolved");
    if (finalState.stateName === "Resolved") {
      expect(finalState.operand).toBe(2);
    }
  });

  /**
   * It seems to work. But wow, what a clunky interface. Lets see if we can do
   * better...
   */
  it("should multiply 4 and 5", () => {
    const buttonsPressed = ["*", 4, 5] as const;
    /**
     * If you're not familiar with the reduce function, you should probably read
     * the docs: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce
     *
     * It's a very widely used general function available in most programming
     * languages. Some other languages refer to it as "fold". It comes in a few
     * variations, and this is where the reducer pattern got its name.
     */
    const result = buttonsPressed.reduce<State>(
      (state, button) =>
        /** We just need one teeny tiny additional function to map simple
         * operators and numbers to the relevant Action objects. It's defined
         * below.
         */
        reducer(state, buttonToAction(button)),
      { stateName: "FreshState" },
    );

    expectResolvedCalculationResult(result, 20);
  });

  /**
   * That got a little lost in the comments, lets see another example.
   */
  it("divides 57 by 3", () => {
    const resultState: State = (["/", 57, 3] as const).reduce<State>(
      (state, button) => reducer(state, buttonToAction(button)),
      { stateName: "FreshState" },
    );
    expectResolvedCalculationResult(resultState, 19);
  });

  /**
   * It's closer, but we can do better.
   */
});

/**
 * Here's our custom assertion function
 */
function expectResolvedCalculationResult(
  state: State,
  expected: ResolvedState["operand"],
) {
  expect(state.stateName).toBe("Resolved");
  if (state.stateName === "Resolved") {
    expect(state.operand).toBe(expected);
  }
}

/**
 * And here's the `operatorToAction function we needed`
 */
function buttonToAction(button: number | Operator | "C"): Action {
  if (button === "C") {
    return {
      type: "InputClearAction",
    };
  } else if (typeof button === "number") {
    return {
      type: "InputOperandAction",
      operand: button,
    };
  } else {
    return {
      type: "InputOperatorAction",
      operator: button,
    };
  }
}

/**
 * Lets define a type that represents a stream of input from the user
 */
type InputStream = ("C" | Operator | number)[];

/**
 * Here's the "nice interface" to our reducer. It gets to the core of the
 * reducer pattern - it accepts an "input stream", i.e. a stream of all the
 * state transitions that are possible within the scope of the application, and
 * "reduces" over the stream to perform the calculation. In doing so, by
 * following the rules of the reducer pattern (and with some help from the type
 * system), we get a guarantee that the application will always be in a valid
 * state.
 */
function calculate(inputStream: InputStream) {
  return inputStream.reduce<State>(
    (state, button) => reducer(state, buttonToAction(button)),
    { stateName: "FreshState" },
  );
}

/**
 * Lets do some more tests to see the calculation function in action.
 */

describe("Reducer", () => {
  it("subtracts", () => {
    const result = calculate(["-", 5, 3]);
    expectResolvedCalculationResult(result, 2);
  });
  it("clears", () => {
    const result = calculate(["-", 5, 3, "C"]);
    expect(result.stateName).toBe("FreshState");
  });
  it("errors", () => {
    expect(calculate(["-", "*"]).stateName).toBe("Error");
  });
});

/**
 * Pretty nice interface! And with all these guarantees about the state
 * integrity. This demonstrates some of the big advantages of functional
 * programming.
 *
 * There's quite a lot more to the reducer pattern. If you'd like to do more
 * research, I suggest the following avenues:
 *
 * - How asynchronous or impure operations can be handled in this paradigm
 *   (search for "reducer sagas" or "reducer thunks")
 * - There's already a significant amount of code in this trivial example,
 *   surely representing a full real-world application as a reducer is
 *   impractical? Not when you consider that reducers can be combined. There are
 *   some pretty good results for the topic "combining reducers".
 */

/**
 * If you'd like to test your understanding of the reducer paradigm, you could
 * try out some of the following challenges. Remember to keep your reducer
 * function pure!
 *
 * Challenges:
 * 1. Add an additional operator, such as modulo, or pow
 * 2. Add a single-operand value, like square or square root
 * 3. Modify the state model to allow the user to use the calculator in infix
 *    mode (1+1 rather than +11), or to allow the use of *either* infix or
 *    prefix mode.
 * 4. Refine the types. Make a reducer where the types won't align if the action
 *    doesn't apply to the input state. Make a `calculate` function that will
 *    type check only for valid input streams at compile time.
 */

/**
 * The reducer monad is just one way to manage state in a purely functional
 * manner. You can also check out other ways to implement state machines, as
 * well as the Reader monad.
 *
 * Thanks for being interested in functional programming!
 */
