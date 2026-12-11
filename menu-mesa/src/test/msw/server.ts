import { setupServer } from 'msw/node'
import { handlersGraphql } from './handlers.graphql'

export const server = setupServer(...handlersGraphql)
