from flask import Flask, render_template

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

if __name__ == '__main__':
    # Run the app on host 0.0.0.0 so it can be accessed from other devices on the network,
    # and use port 5000.
    app.run(host='0.0.0.0', port=5000, debug=True)
