# Lesson 22: a real MCP server, and one small folder

`npm ci --ignore-scripts` here installs the official filesystem server, exactly version 2.5.0. Then, in `lab/server`: `npm run l22 -- hello`.
It asks for Node 24 or newer. The runs of this lesson were made with Node 22.23.4: npm warns, and the calls that we used worked.
The server may use `folder/` and nothing else. `outside/` is there to check exactly that.
