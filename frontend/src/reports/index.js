import * as modules from './modules.js'
import sales from './sales.js'
import product from './product.js'
import stock from './stock.js'
import footfall from './footfall.js'
import finance from './finance.js'
import branch from './branch.js'
import management from './management.js'

export const MODULES = modules
export const GROUPS = [
  { id: 'sales', title: 'Sales reports', reports: sales },
  { id: 'product', title: 'Product reports', reports: product },
  { id: 'stock', title: 'Stock reports', reports: stock },
  { id: 'footfall', title: 'Footfall reports', reports: footfall },
  { id: 'finance', title: 'Finance & Tally reports', reports: finance },
  { id: 'branch', title: 'Branch comparison', reports: branch },
  { id: 'management', title: 'Management & growth', reports: management },
]
