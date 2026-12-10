import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { sessionRestored, sessionEnded } from '../actions/session'

/** The signed-in player. Credit is part of the game (game/engine.ts). */
interface UserState {
    username: string | null,
    /** False until the saved game (if any) has been checked, in the browser. */
    ready: boolean,
}

const initialState: UserState = {
    username: null,
    ready: false,
}

const userSlice = createSlice({
    name: 'user',
    initialState,
    reducers: {
        setUser(state, action: PayloadAction<string>) {
            state.username = action.payload
        },
    },
    extraReducers: builder => {
        builder
            .addCase(sessionRestored, (state, { payload }) => {
                state.ready = true
                if (payload) state.username = payload.username
            })
            .addCase(sessionEnded, state => {
                state.username = null
            })
    },
})

export type { UserState }
export const { setUser } = userSlice.actions
export default userSlice.reducer
