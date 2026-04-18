// Typed operator definitions used in the formula builder.
export interface FormulaOperator {
  label: string;
  insert: string;
}

export const FORMULA_OPERATORS: FormulaOperator[] = [
  { label: "+",        insert: "+"        },
  { label: "-",        insert: "-"        },
  { label: "*",        insert: "*"        },
  { label: "/",        insert: "/"        },
  { label: ">=",       insert: ">="       },
  { label: "<=",       insert: "<="       },
  { label: '<>""',     insert: '<>""'     },
  { label: "SUM()",    insert: "SUM()"    },
  { label: "IF(,,)",   insert: "IF(,,)"   },
];
