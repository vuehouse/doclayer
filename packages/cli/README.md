# @vuehouse/dl-cli

CLI ([Command Line Interface](https://en.wikipedia.org/wiki/Command-line_interface)) for [DocLayer](https://doclayer.dev).

Binary: `doclayer`.

## Installation

Install the CLI globally.

```sh
pnpm add -g @vuehouse/dl-cli
```

Run it once without a global install.

```sh
pnpx @vuehouse/dl-cli@latest (command)
```

## Usage

Below you can find the commands available.

### `init`

Creates a new DocLayer project based on the [Boilerplate](https://github.com/vuehouse/doclayer-bp) application.

```sh
# Clone into ./doclayer
doclayer init

# Clone into a named directory
doclayer init my-docs-app

# Clone over HTTPS when SSH keys are not set up
doclayer init my-docs-app --https
```

## Scripts

```sh
# Build the CLI
pnpm build

# Watch the CLI
pnpm dev
```

CLI is a subject of an extensive development. Commands and their behavior may change.

---

**License**: MIT © [vue.house](https://vue.house)
