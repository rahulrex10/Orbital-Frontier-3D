import 'dart:js_interop';

@JS('renderFlight')
external void renderFlight(JSString state);

void syncScene(String state) => renderFlight(state.toJS);
@JS('installFlightPause')
external void installFlightPause(JSFunction handler);
void registerPause(void Function() handler) => installFlightPause(handler.toJS);
