"""A simple command-line calculator."""


def calculate(first, operator, second):
	"""Calculate using one of the four basic arithmetic operators."""
	if operator == "+":
		return first + second
	if operator == "-":
		return first - second
	if operator == "*":
		return first * second
	if operator == "/":
		if second == 0:
			raise ZeroDivisionError("Cannot divide by zero.")
		return first / second
	raise ValueError("Operator must be +, -, *, or /.")


def main():
	print("Basic Calculator (type q to quit)")
	while True:
		first = input("First number: ").strip()
		if first.lower() == "q":
			break
		operator = input("Operator (+, -, *, /): ").strip()
		second = input("Second number: ").strip()
		if second.lower() == "q":
			break

		try:
			result = calculate(float(first), operator, float(second))
			print(f"Result: {result:g}")
		except (ValueError, ZeroDivisionError) as error:
			print(f"Error: {error}")


if __name__ == "__main__":
	main()
