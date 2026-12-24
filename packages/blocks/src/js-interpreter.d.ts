// The part of JS-Interpreter that is used; it has no types of its own.
declare module "js-interpreter" {
  type Value = string | number | boolean | undefined;
  export default class Interpreter {
    constructor(code: string, setUp?: (interpreter: Interpreter, scope: object) => void);
    /** True while it waits for an async function. */
    run(): boolean;
    setProperty(object: object, name: string, value: unknown): void;
    createNativeFunction(work: (...values: never[]) => Value): unknown;
    /** `work` gets one more value at the end: the function to call with the result. */
    createAsyncFunction(work: (...values: never[]) => void): unknown;
  }
}
