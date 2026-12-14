# Kart Rush product specification

A driver opens a link and tries to improve a lap without waiting for another
player. The differentiator is a visible comparison against a recorded run.
A reviewer should be able to finish a second attempt even if the API is down.

| Feature | Functional | Technical | Initial scope |
| --- | --- | --- | --- |
| FEAT-001 Driving | [Rules](functional/01-driving.md) | [Simulation](technical/01-driving.md) | Vehicle prototype |
| FEAT-002 Race | [Rules](functional/02-race.md) | [Clock and gates](technical/02-race.md) | Single lap |
| FEAT-003 Web | [Rules](functional/03-web.md) | [Rendering](technical/03-web.md) | Desktop preview |
| FEAT-004 Challenges | [Rules](functional/04-challenges.md) | [Verification](technical/04-challenges.md) | Local API first |

These are target behaviors. See the [README](../../README.md) for delivered scope.
A passing build alone never establishes player acceptance. Match each AC suffix
to its TC in the corresponding technical file. Record build, browser, device,
observations and pass/fail when executing the cases.

- [Module map](../../CAPABILITIES.md)
- [Release criteria and risk register](cross-cutting.md)
- [Architecture and deployment](../architecture/README.md)
- [HTTP contract](../../api/openapi.yaml)
- [Local commands](../../README.md)

Future decisions include gamepad support, multiple vehicles and tracks, and
whether to retain public records beyond the event. Each new track needs its
own versioned rules, standings and playability check.
