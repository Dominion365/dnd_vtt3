
/**
 * Behavior Tree Implementation
 *
 * Core classes for the Behavior Tree system used by the AI Controller.
 */

export const NodeStatus = {
  SUCCESS: 'SUCCESS',
  FAILURE: 'FAILURE',
  RUNNING: 'RUNNING'
};

export class BehaviorNode {
  constructor(name = 'Node') {
    this.name = name;
  }

  /**
   * Execute the node.
   * @param {Object} context - The context containing state, entity, etc.
   * @returns {string} NodeStatus
   */
  execute(context) {
    throw new Error('execute method must be implemented');
  }
}

// Composite Nodes (Selector, Sequence)

export class Selector extends BehaviorNode {
  constructor(name, children = []) {
    super(name);
    this.children = children;
  }

  execute(context) {
    for (const child of this.children) {
      const status = child.execute(context);
      if (status !== NodeStatus.FAILURE) {
        return status;
      }
    }
    return NodeStatus.FAILURE;
  }
}

export class Sequence extends BehaviorNode {
  constructor(name, children = []) {
    super(name);
    this.children = children;
  }

  execute(context) {
    for (const child of this.children) {
      const status = child.execute(context);
      if (status !== NodeStatus.SUCCESS) {
        return status;
      }
    }
    return NodeStatus.SUCCESS;
  }
}

// Decorator Nodes (Inverter, Succeeder, Repeater)

export class Inverter extends BehaviorNode {
  constructor(name, child) {
    super(name);
    this.child = child;
  }

  execute(context) {
    const status = this.child.execute(context);
    if (status === NodeStatus.SUCCESS) return NodeStatus.FAILURE;
    if (status === NodeStatus.FAILURE) return NodeStatus.SUCCESS;
    return status;
  }
}

export class Succeeder extends BehaviorNode {
  constructor(name, child) {
    super(name);
    this.child = child;
  }

  execute(context) {
    const status = this.child.execute(context);
    if (status === NodeStatus.RUNNING) return NodeStatus.RUNNING;
    return NodeStatus.SUCCESS;
  }
}

// Leaf Nodes (Action, Condition)

export class Action extends BehaviorNode {
  constructor(name, actionFn) {
    super(name);
    this.actionFn = actionFn;
  }

  execute(context) {
    return this.actionFn(context);
  }
}

export class Condition extends BehaviorNode {
  constructor(name, conditionFn) {
    super(name);
    this.conditionFn = conditionFn;
  }

  execute(context) {
    return this.conditionFn(context) ? NodeStatus.SUCCESS : NodeStatus.FAILURE;
  }
}
