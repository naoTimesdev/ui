/** Ask the browser for a passkey, `undefined` if the user closed the dialog */
async function ask(run: () => Promise<Credential | null>) {
  try {
    return ((await run()) as PublicKeyCredential | null)?.toJSON();
  } catch (error) {
    if (error instanceof DOMException && error.name === "NotAllowedError") {
      return undefined;
    }

    throw error;
  }
}

/** Older browsers cannot read the options of the server */
export const supportsPasskeys = () =>
  "PublicKeyCredential" in window &&
  "parseRequestOptionsFromJSON" in PublicKeyCredential &&
  "parseCreationOptionsFromJSON" in PublicKeyCredential;

export const getPasskey = (options: unknown) =>
  ask(() =>
    navigator.credentials.get({
      publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(
        options as PublicKeyCredentialRequestOptionsJSON,
      ),
    }),
  );

export const createPasskey = (options: unknown) =>
  ask(() =>
    navigator.credentials.create({
      publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(
        options as PublicKeyCredentialCreationOptionsJSON,
      ),
    }),
  );
