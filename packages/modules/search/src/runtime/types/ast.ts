export type AST = SQL[][];

/** SQL statement defined within the Abstract Syntax Tree (AST). */
export interface SQL {
  /** SQL statement type (e.g., "insert", "select", etc.). */
  type: string;
  /** SQL table references involved in the statement. */
  table: TableReference[];
  /** SQL column names or null if not applicable. */
  columns: string[] | null;
  /** SQL expression lists representing values. */
  values: ExpressionList[] | { values: ExpressionList[] };
  /** Partition information or null if not applicable. */
  partition: any | null;
  /** SQL prefix string or null if not applicable. */
  prefix: string | null;
  /** SQL information for handling duplicate updates or null if not applicable. */
  on_duplicate_update: any | null;
}
/** SQL table reference defined within the Abstract Syntax Tree (AST). */
export interface TableReference {
  /** SQL database name or null if not applicable. */
  db: string | null;
  /** SQL table name. */
  table: string;
  /** SQL alias for the table or null if not applicable. */
  as: string | null;
}
/** SQL expression list defined within the Abstract Syntax Tree (AST). */
export interface ExpressionList {
  /** SQL expression list type (e.g., "expr_list", etc.). */
  type: string;
  /** SQL expressions. */
  value: Expression[];
}
/** SQL expression defined within the Abstract Syntax Tree (AST). */
export interface Expression {
  /** SQL expression type (e.g., "single_quote_string", etc.). */
  type: string;
  /** SQL expression value or null if not applicable. */
  value: string | null;
}
/** Block body (after parsing). */
type BlockBody = {
  /** Table of contents from the content page. */
  toc?: null | {
    /** Block title (content page title). */
    title: string;
    /** Block search depth. */
    searchDepth: number;
    /** Headings level depth. */
    depth: number;
    /** Block links, dedicated to content page. */
    links:
      | []
      | {
          title: string;
          url: string;
          depth: number;
          children?: Record<string, unknown>[];
        }[];
  };
  title: string;
  description: string;
  type: string;
  value: (string | string[] | Record<string, any> | Record<string, any>[])[];
};
/** AST Block (after parsing). */
export type Block = BlockBody & {
  body: BlockBody;
};
/** The final structure of the Search-ready content block. */
export type ContentBlock = {
  /** Table of contents from the content page. */
  toc: Block['toc'];
  /** Meta data built on top of the content page. */
  meta: null | Partial<{
    /** Prompts for the content page. */
    prompts: Record<string, string[]>;
    /** Title of the content page. */
    title: string;
    /** Description of the content page. */
    description: string;
    /** URL of the content page. */
    url: string;
    /** Rref of the shared component. */
    rref: string;
  }>;
  /** Parsed, prepared content from the content page delivered as AST. */
  content: Record<`#${string}`, string>;
};
/** Dictionary for search and content processing. */
export type Dictionary = Record<string, string | string[] | RegExp | RegExp[]>;
/** Content Parser Input Data. */
export type ParserInput = {
  /** AST to parse. */
  ast: AST;
  /** Collection name. */
  collection: string;
  /**
   * The shared content.
   *
   *  By default it should be passed as an parsed flattened content object,
   *  if passed as `false`, it will be held in the memory and passed for the further processing.
   *
   *  @default {undefined}
   */
  sharedContent?: Record<string, string> | false | undefined;
};
