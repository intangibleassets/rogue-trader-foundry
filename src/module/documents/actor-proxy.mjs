import { RogueTraderBaseActor } from './base-actor.mjs';

const actorHandler = {
    construct(_, args) {
        const type = args[0]?.type;
        const cls = CONFIG.Actor.documentClasses[type] ?? RogueTraderBaseActor;
        return new cls(...args);
    },
    get(target, prop, receiver) {
        if (prop === Symbol.hasInstance) return (instance) => instance instanceof Actor;
        return Reflect.get(target, prop, receiver);
    },
};

export const RogueTraderActorProxy = new Proxy(RogueTraderBaseActor, actorHandler);
